CREATE OR REPLACE FUNCTION public.create_public_booking(p_salon_slug text, p_staff_id uuid, p_service_ids uuid[], p_starts_at timestamp with time zone, p_customer_name text, p_customer_phone text, p_customer_email text DEFAULT NULL::text, p_notes text DEFAULT NULL::text, p_payment_method payment_method DEFAULT 'pay_at_salon'::payment_method)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_service_count integer;
  v_verified_email text;
begin
  -- Guest bookings are allowed, but all customer contact fields are mandatory.
  if coalesce(trim(p_customer_name), '') = ''
     or coalesce(trim(p_customer_phone), '') = ''
     or coalesce(trim(p_customer_email), '') = '' then
    raise exception 'Customer name, mobile number, and email are required';
  end if;
  if trim(p_customer_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid customer email address';
  end if;

  -- Signed-in customers must use their verified account email. Guests use the required form email.
  if auth.uid() is not null then
    select lower(u.email) into v_verified_email
    from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.email is not null;
    if v_verified_email is null then
      raise exception 'Verify your email address before booking';
    end if;
  else
    v_verified_email := lower(trim(p_customer_email));
  end if;

  if length(trim(p_customer_name)) > 120 or length(trim(p_customer_phone)) > 32
     or length(trim(p_customer_email)) > 254
     or coalesce(length(trim(p_notes)), 0) > 1000 then
    raise exception 'Customer details exceed the allowed length';
  end if;
  if p_payment_method is distinct from 'pay_at_salon'::public.payment_method then
    raise exception 'This payment method is not enabled';
  end if;
  if p_service_ids is null or cardinality(p_service_ids) = 0 or cardinality(p_service_ids) > 8 then
    raise exception 'Select between 1 and 8 services';
  end if;
  if p_starts_at is null or p_starts_at <= now() then
    raise exception 'Choose a future appointment time';
  end if;

  select * into v_salon from public.salons
  where slug = p_salon_slug and is_active = true;
  if not found then raise exception 'Salon is unavailable'; end if;

  select count(*), coalesce(sum(duration_minutes), 0), coalesce(sum(price), 0)
    into v_service_count, v_duration, v_subtotal
  from public.services
  where salon_id = v_salon.id and id = any(p_service_ids) and is_active = true;
  if v_service_count <> cardinality(p_service_ids) then
    raise exception 'One or more selected services are unavailable';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_duration);
  v_local_start := p_starts_at at time zone v_salon.timezone;
  v_weekday := extract(dow from v_local_start)::integer;

  if v_local_start::time < v_salon.opening_time
     or (v_ends_at at time zone v_salon.timezone)::time > v_salon.closing_time
     or (v_ends_at at time zone v_salon.timezone)::date <> v_local_start::date then
    raise exception 'Appointment is outside salon opening hours';
  end if;

  if p_staff_id is not null then
    select * into v_staff from public.staff
    where id = p_staff_id and salon_id = v_salon.id and is_active = true;
    if not found then raise exception 'Selected specialist is unavailable'; end if;
    if exists (
      select 1 from unnest(p_service_ids) requested(id)
      where not exists (
        select 1 from public.staff_services ss
        where ss.salon_id = v_salon.id and ss.staff_id = v_staff.id and ss.service_id = requested.id
      )
    ) then raise exception 'Specialist is not assigned to every selected service'; end if;
  else
    select st.* into v_staff
    from public.staff st
    where st.salon_id = v_salon.id and st.is_active = true
      and not exists (
        select 1 from unnest(p_service_ids) requested(id)
        where not exists (
          select 1 from public.staff_services ss
          where ss.salon_id = v_salon.id and ss.staff_id = st.id and ss.service_id = requested.id
        )
      )
      and exists (
        select 1 from public.staff_working_hours wh
        where wh.salon_id = v_salon.id and wh.staff_id = st.id
          and wh.weekday = v_weekday and wh.is_day_off = false
          and v_local_start::time >= wh.start_time
          and (v_ends_at at time zone v_salon.timezone)::time <= wh.end_time
      )
      and not exists (
        select 1 from public.staff_time_off off
        where off.salon_id = v_salon.id and off.staff_id = st.id
          and tstzrange(off.starts_at, off.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
      )
      and not exists (
        select 1 from public.bookings b
        where b.staff_id = st.id and b.status not in ('cancelled', 'no_show')
          and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
      )
    order by st.rating desc, st.id
    limit 1;
    if not found then raise exception 'No specialist is available for this time'; end if;
  end if;

  if not exists (
    select 1 from public.staff_working_hours wh
    where wh.salon_id = v_salon.id and wh.staff_id = v_staff.id
      and wh.weekday = v_weekday and wh.is_day_off = false
      and v_local_start::time >= wh.start_time
      and (v_ends_at at time zone v_salon.timezone)::time <= wh.end_time
  ) then raise exception 'Specialist is not scheduled at this time'; end if;

  if exists (
    select 1 from public.staff_time_off off
    where off.salon_id = v_salon.id and off.staff_id = v_staff.id
      and tstzrange(off.starts_at, off.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'Specialist is unavailable at this time'; end if;

  if exists (
    select 1 from public.bookings b
    where b.staff_id = v_staff.id and b.status not in ('cancelled', 'no_show')
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'This appointment slot has just been booked'; end if;

  -- Do not let an unverified public phone number overwrite or claim an existing customer identity.
  insert into public.customers (salon_id, full_name, phone, email)
  values (v_salon.id, trim(p_customer_name), trim(p_customer_phone), v_verified_email)
  on conflict (salon_id, phone) do nothing
  returning id into v_customer_id;

  if v_customer_id is null then
    select c.id into v_customer_id
    from public.customers c
    where c.salon_id = v_salon.id and c.phone = trim(p_customer_phone)
    limit 1;
  end if;

  v_tax := case when v_salon.vat_enabled then round(v_subtotal * v_salon.vat_percent / 100, 3) else 0 end;

  insert into public.bookings (
    salon_id, customer_id, staff_id, starts_at, ends_at,
    subtotal, tax_amount, total, customer_name, customer_phone,
    customer_email, notes, payment_method, payment_status, source
  ) values (
    v_salon.id, v_customer_id, v_staff.id, p_starts_at, v_ends_at,
    v_subtotal, v_tax, v_subtotal + v_tax, trim(p_customer_name),
    trim(p_customer_phone), v_verified_email,
    nullif(trim(p_notes), ''), p_payment_method, 'unpaid', 'online'
  ) returning id into v_booking_id;

  insert into public.booking_services (booking_id, service_id, service_name, duration_minutes, unit_price)
  select v_booking_id, s.id, s.name, s.duration_minutes, s.price
  from public.services s
  where s.salon_id = v_salon.id and s.id = any(p_service_ids);

  return v_booking_id;
end;
$function$
;

revoke execute on function public.create_public_booking(text, uuid, uuid[], timestamp with time zone, text, text, text, text, public.payment_method) from public, anon, authenticated;
grant execute on function public.create_public_booking(text, uuid, uuid[], timestamp with time zone, text, text, text, text, public.payment_method) to anon, authenticated, service_role;
