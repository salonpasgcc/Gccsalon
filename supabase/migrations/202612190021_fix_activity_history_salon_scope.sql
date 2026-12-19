-- Keep audit history after salon deletion and resolve the salon row's own primary key.
alter table public.activity_logs
  drop constraint if exists activity_logs_salon_id_fkey;

create or replace function public.capture_activity_log()
returns trigger
language plpgsql
security definer
set search_path = ''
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
    v_row := to_jsonb(old);
    v_old := v_row;
  elsif tg_op = 'UPDATE' then
    v_row := to_jsonb(new);
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
  else
    v_row := to_jsonb(new);
    v_new := v_row;
  end if;

  if tg_table_name = 'booking_services' then
    select b.salon_id into v_salon_id
    from public.bookings b
    where b.id = (v_row ->> 'booking_id')::uuid;
  elsif tg_table_name = 'salons' then
    v_salon_id := (v_row ->> 'id')::uuid;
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
    left join public.salon_members m
      on m.user_id = v_actor_id and m.salon_id = v_salon_id;
  end if;

  v_record_id := coalesce(
    v_row ->> 'id',
    case when tg_table_name = 'staff_services'
      then concat_ws(':', v_row ->> 'staff_id', v_row ->> 'service_id')
      else v_row ->> 'booking_id'
    end,
    'unknown'
  );

  -- Exclude customer-identifying data and free-text notes from snapshots.
  v_old := case when v_old is null then null else
    v_old - array['customer_name','customer_phone','customer_email','full_name','phone','email','notes']::text[] end;
  v_new := case when v_new is null then null else
    v_new - array['customer_name','customer_phone','customer_email','full_name','phone','email','notes']::text[] end;

  v_record_label := coalesce(
    v_row ->> 'name',
    v_row ->> 'display_name',
    v_row ->> 'slug',
    v_row ->> 'service_name',
    tg_table_name || ' record'
  );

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
