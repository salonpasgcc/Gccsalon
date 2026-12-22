-- Booking engine: server-side validation and overlap protection.
create extension if not exists btree_gist;

alter table public.bookings
  add constraint bookings_no_staff_overlap
  exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status not in ('cancelled', 'no_show'));

create or replace function public.create_public_booking(
  p_salon_slug text,
  p_staff_id uuid,
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_notes text default null,
  p_payment_method public.payment_method default 'pay_at_salon'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons%rowtype;
  v_staff public.staff%rowtype;
  v_customer_id uuid;
  v_booking_id uuid;
  v_duration integer;
  v_subtotal numeric(12,3);
  v_tax numeric(12,3);
  v_ends_at timestamptz;
  v_local_start timestamp;
  v_weekday integer;
  v_open_count integer;
  v_service_count integer;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Customer name and phone are required';
  end if;
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'Select at least one service';
  end if;
  if cardinality(p_service_ids) > 8 then
    raise exception 'A booking can contain at most 8 services';
  end if;

  select * into v_salon from public.salons
  where slug = p_salon_slug and is_active = true;
  if not found then raise exception 'Salon is unavailable'; end if;

  select * into v_staff from public.staff
  where id = p_staff_id and salon_id = v_salon.id and is_active = true;
  if not found then raise exception 'Selected specialist is unavailable'; end if;

  select count(*), coalesce(sum(duration_minutes), 0), coalesce(sum(price), 0)
    into v_service_count, v_duration, v_subtotal
  from public.services
  where salon_id = v_salon.id
    and id = any(p_service_ids)
    and is_active = true;

  if v_service_count <> cardinality(p_service_ids) then
    raise exception 'One or more selected services are unavailable';
  end if;

  if exists (
    select 1 from unnest(p_service_ids) as requested(id)
    where not exists (
      select 1 from public.staff_services ss
      where ss.salon_id = v_salon.id and ss.staff_id = p_staff_id and ss.service_id = requested.id
    )
  ) then
    raise exception 'Specialist is not assigned to every selected service';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_duration);
  v_local_start := p_starts_at at time zone v_salon.timezone;
  v_weekday := extract(dow from v_local_start)::integer;

  if p_starts_at <= now() then raise exception 'Choose a future appointment time'; end if;
  if v_local_start::time < v_salon.opening_time
     or (v_ends_at at time zone v_salon.timezone)::time > v_salon.closing_time
     or (v_ends_at at time zone v_salon.timezone)::date <> v_local_start::date then
    raise exception 'Appointment is outside salon opening hours';
  end if;

  select count(*) into v_open_count
  from public.staff_working_hours wh
  where wh.salon_id = v_salon.id
    and wh.staff_id = p_staff_id
    and wh.weekday = v_weekday
    and wh.is_day_off = false
    and v_local_start::time >= wh.start_time
    and (v_ends_at at time zone v_salon.timezone)::time <= wh.end_time;

  if v_open_count = 0 then raise exception 'Specialist is not scheduled at this time'; end if;

  if exists (
    select 1 from public.staff_time_off off
    where off.salon_id = v_salon.id and off.staff_id = p_staff_id
      and tstzrange(off.starts_at, off.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'Specialist is unavailable at this time'; end if;

  if exists (
    select 1 from public.bookings b
    where b.staff_id = p_staff_id
      and b.status not in ('cancelled', 'no_show')
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'This appointment slot has just been booked'; end if;

  insert into public.customers (salon_id, full_name, phone, email)
  values (v_salon.id, trim(p_customer_name), trim(p_customer_phone), nullif(trim(p_customer_email), ''))
  on conflict (salon_id, phone) do update
    set full_name = excluded.full_name,
        email = coalesce(excluded.email, public.customers.email)
  returning id into v_customer_id;

  v_tax := case when v_salon.vat_enabled then round(v_subtotal * v_salon.vat_percent / 100, 3) else 0 end;

  insert into public.bookings (
    salon_id, customer_id, staff_id, starts_at, ends_at,
    subtotal, tax_amount, total, customer_name, customer_phone,
    customer_email, notes, payment_method, source
  ) values (
    v_salon.id, v_customer_id, p_staff_id, p_starts_at, v_ends_at,
    v_subtotal, v_tax, v_subtotal + v_tax, trim(p_customer_name),
    trim(p_customer_phone), nullif(trim(p_customer_email), ''),
    nullif(trim(p_notes), ''), p_payment_method, 'online'
  ) returning id into v_booking_id;

  insert into public.booking_services (booking_id, service_id, service_name, duration_minutes, unit_price)
  select v_booking_id, s.id, s.name, s.duration_minutes, s.price
  from public.services s
  where s.salon_id = v_salon.id and s.id = any(p_service_ids);

  return v_booking_id;
end;
$$;

revoke all on function public.create_public_booking(text, uuid, uuid[], timestamptz, text, text, text, text, public.payment_method) from public;
grant execute on function public.create_public_booking(text, uuid, uuid[], timestamptz, text, text, text, text, public.payment_method) to anon, authenticated;

-- Public read-only logo/cover assets. Upload authorization is limited to salon managers.
insert into storage.buckets (id, name, public)
values ('salon-assets', 'salon-assets', true)
on conflict (id) do nothing;

create policy "Public can view salon assets"
on storage.objects for select
using (bucket_id = 'salon-assets');

create policy "Salon managers can upload salon assets"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'salon-assets'
  and public.has_salon_role(
    (storage.foldername(name))[1]::uuid,
    array['owner','manager']::public.salon_role[]
  )
);

create policy "Salon managers can update salon assets"
on storage.objects for update to authenticated
using (
  bucket_id = 'salon-assets'
  and public.has_salon_role(
    (storage.foldername(name))[1]::uuid,
    array['owner','manager']::public.salon_role[]
  )
)
with check (
  bucket_id = 'salon-assets'
  and public.has_salon_role(
    (storage.foldername(name))[1]::uuid,
    array['owner','manager']::public.salon_role[]
  )
);

create policy "Salon managers can delete salon assets"
on storage.objects for delete to authenticated
using (
  bucket_id = 'salon-assets'
  and public.has_salon_role(
    (storage.foldername(name))[1]::uuid,
    array['owner','manager']::public.salon_role[]
  )
);
