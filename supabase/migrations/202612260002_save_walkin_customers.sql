create or replace function public.save_walkin_customer(
  p_salon_id uuid,
  p_full_name text,
  p_phone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid;
begin
  if auth.uid() is null or not public.has_salon_permission(p_salon_id, 'bookings_manage') then
    raise exception 'You do not have permission to save walk-in customers';
  end if;

  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Walk-in customer name and mobile number are required';
  end if;
  if length(trim(p_full_name)) > 120 or length(trim(p_phone)) > 32 then
    raise exception 'Customer details exceed the allowed length';
  end if;

  insert into public.customers (salon_id, full_name, phone)
  values (p_salon_id, trim(p_full_name), trim(p_phone))
  on conflict (salon_id, phone)
  do update set full_name = excluded.full_name
  returning id into v_customer_id;

  return v_customer_id;
end;
$$;

revoke all on function public.save_walkin_customer(uuid, text, text) from public, anon;
grant execute on function public.save_walkin_customer(uuid, text, text) to authenticated;
