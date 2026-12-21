alter table public.staff_account_links
  add column if not exists access_role public.salon_role not null default 'staff'::public.salon_role;

alter table public.staff_account_links
  drop constraint if exists staff_account_links_access_role_check;
alter table public.staff_account_links
  add constraint staff_account_links_access_role_check
  check (access_role in ('staff'::public.salon_role, 'cashier'::public.salon_role));

create or replace function public.claim_staff_account(p_salon_id uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmed_at timestamptz;
  v_staff_id uuid;
  v_staff_name text;
  v_existing_role public.salon_role;
  v_access_role public.salon_role;
begin
  if v_user_id is null then raise exception 'Sign in before linking a staff account.'; end if;
  select u.email, u.email_confirmed_at into v_email, v_confirmed_at
    from auth.users u where u.id = v_user_id;
  if v_email is null or v_confirmed_at is null then
    raise exception 'Verify your email address before team access can be activated.';
  end if;
  select sm.role into v_existing_role from public.salon_members sm
    where sm.salon_id = p_salon_id and sm.user_id = v_user_id;
  if v_existing_role in ('owner'::public.salon_role, 'manager'::public.salon_role) then
    raise exception 'This account already has management access.';
  end if;
  select s.id, s.display_name, l.access_role
    into v_staff_id, v_staff_name, v_access_role
    from public.staff s
    join public.staff_account_links l on l.staff_id = s.id and l.salon_id = s.salon_id
   where s.salon_id = p_salon_id and lower(l.email) = lower(v_email)
     and s.is_active = true and (s.profile_id is null or s.profile_id = v_user_id)
   for update of s;
  if v_staff_id is null then
    raise exception 'No active team profile is assigned to this verified email. Ask the salon owner to assign your email.';
  end if;
  insert into public.profiles (id, full_name) values (v_user_id, v_staff_name)
    on conflict (id) do nothing;
  update public.staff set profile_id = v_user_id where id = v_staff_id and salon_id = p_salon_id;
  insert into public.salon_members (salon_id, user_id, role, is_active)
  values (p_salon_id, v_user_id, v_access_role, true)
  on conflict (salon_id, user_id) do update
    set role = excluded.role, is_active = true
    where public.salon_members.role in ('staff'::public.salon_role, 'cashier'::public.salon_role);
  if not exists (
    select 1 from public.salon_members sm
    where sm.salon_id = p_salon_id and sm.user_id = v_user_id
      and sm.role = v_access_role and sm.is_active = true
  ) then raise exception 'This account cannot be assigned to the selected team role.'; end if;
  return v_staff_id;
end;
$function$;

drop policy if exists "Cashiers can read salon bookings" on public.bookings;
create policy "Cashiers can read salon bookings"
on public.bookings for select to authenticated
using (public.has_salon_role(salon_id, array['cashier'::public.salon_role]));

create or replace function public.record_booking_payment(
  p_salon_id uuid,
  p_booking_id uuid,
  p_paid boolean,
  p_method text
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_method text;
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if not public.has_salon_role(
    p_salon_id,
    array['owner'::public.salon_role, 'manager'::public.salon_role, 'cashier'::public.salon_role]
  ) then raise exception 'You do not have permission to record payments.'; end if;

  if p_paid then
    if p_method not in ('cash', 'visa', 'mastercard', 'card') then
      raise exception 'Choose a valid payment method.';
    end if;
    v_method := p_method;
  else
    v_method := 'pay_at_salon';
  end if;

  update public.bookings
     set payment_status = case when p_paid then 'paid' else 'unpaid' end,
         payment_method = v_method
   where id = p_booking_id and salon_id = p_salon_id;
  if not found then raise exception 'Booking not found for this salon.'; end if;
end;
$function$;

revoke all on function public.record_booking_payment(uuid, uuid, boolean, text) from public, anon;
grant execute on function public.record_booking_payment(uuid, uuid, boolean, text) to authenticated;
