create table public.activity_logs (
  id bigint generated always as identity primary key,
  salon_id uuid not null references public.salons(id) on delete cascade,
  actor_user_id uuid,
  actor_name text not null default 'Unknown user',
  actor_role text not null default 'system',
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  entity_table text not null,
  record_id text not null,
  record_label text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index activity_logs_salon_created_idx on public.activity_logs (salon_id, created_at desc);
create index activity_logs_actor_idx on public.activity_logs (salon_id, actor_user_id, created_at desc);

alter table public.activity_logs enable row level security;
revoke all on table public.activity_logs from public, anon, authenticated;
grant select on table public.activity_logs to authenticated;
grant usage, select on sequence public.activity_logs_id_seq to authenticated;
grant all on table public.activity_logs to service_role;

create policy "Only salon owners can read activity history"
  on public.activity_logs for select to authenticated
  using ((select public.has_salon_role(salon_id, array['owner']::public.salon_role[])));

create or replace function public.prevent_activity_log_mutation()
returns trigger language plpgsql set search_path = ''
as $$
begin
  raise exception 'Activity history is append-only';
end;
$$;

create trigger activity_logs_no_mutation
before update or delete on public.activity_logs
for each row execute function public.prevent_activity_log_mutation();

create or replace function public.capture_activity_log()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_row jsonb;
  v_old jsonb;
  v_new jsonb;
  v_salon_id uuid;
  v_actor_id uuid := auth.uid();
  v_actor_name text := 'Unknown user';
  v_actor_role text := 'system';
  v_record_id text;
  v_record_label text;
begin
  if tg_op = 'DELETE' then
    v_row := to_jsonb(old); v_old := v_row;
  elsif tg_op = 'UPDATE' then
    v_row := to_jsonb(new); v_old := to_jsonb(old); v_new := to_jsonb(new);
  else
    v_row := to_jsonb(new); v_new := v_row;
  end if;

  if tg_table_name = 'booking_services' then
    select b.salon_id into v_salon_id from public.bookings b
    where b.id = (v_row ->> 'booking_id')::uuid;
  else
    v_salon_id := nullif(v_row ->> 'salon_id', '')::uuid;
  end if;

  if v_salon_id is null then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if v_actor_id is not null then
    select coalesce(p.full_name, 'Unknown user'), coalesce(m.role::text, 'customer')
      into v_actor_name, v_actor_role
    from (select 1) seed
    left join public.profiles p on p.id = v_actor_id
    left join public.salon_members m on m.user_id = v_actor_id and m.salon_id = v_salon_id;
  end if;

  v_record_id := coalesce(v_row ->> 'id',
    case when tg_table_name = 'staff_services'
      then concat_ws(':', v_row ->> 'staff_id', v_row ->> 'service_id')
      else v_row ->> 'booking_id' end, 'unknown');

  -- Customer-identifying data and free-text notes are deliberately excluded.
  v_old := case when v_old is null then null else
    v_old - array['customer_name','customer_phone','customer_email','full_name','phone','email','notes']::text[] end;
  v_new := case when v_new is null then null else
    v_new - array['customer_name','customer_phone','customer_email','full_name','phone','email','notes']::text[] end;

  v_record_label := coalesce(v_row ->> 'name', v_row ->> 'display_name',
    v_row ->> 'slug', v_row ->> 'service_name', tg_table_name || ' record');

  insert into public.activity_logs (
    salon_id, actor_user_id, actor_name, actor_role, action,
    entity_table, record_id, record_label, before_data, after_data
  ) values (
    v_salon_id, v_actor_id, v_actor_name, v_actor_role, tg_op,
    tg_table_name, v_record_id, v_record_label, v_old, v_new
  );

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

revoke all on function public.capture_activity_log() from public, anon, authenticated;
revoke all on function public.prevent_activity_log_mutation() from public, anon, authenticated;

create trigger audit_salons after insert or update or delete on public.salons
for each row execute function public.capture_activity_log();
create trigger audit_salon_members after insert or update or delete on public.salon_members
for each row execute function public.capture_activity_log();
create trigger audit_bookings after insert or update or delete on public.bookings
for each row execute function public.capture_activity_log();
create trigger audit_booking_services after insert or update or delete on public.booking_services
for each row execute function public.capture_activity_log();
create trigger audit_customers after insert or update or delete on public.customers
for each row execute function public.capture_activity_log();
create trigger audit_services after insert or update or delete on public.services
for each row execute function public.capture_activity_log();
create trigger audit_staff after insert or update or delete on public.staff
for each row execute function public.capture_activity_log();
create trigger audit_staff_services after insert or update or delete on public.staff_services
for each row execute function public.capture_activity_log();
create trigger audit_staff_working_hours after insert or update or delete on public.staff_working_hours
for each row execute function public.capture_activity_log();
create trigger audit_staff_time_off after insert or update or delete on public.staff_time_off
for each row execute function public.capture_activity_log();
