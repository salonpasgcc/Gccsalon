-- Keep Reception equivalent to Cashier for payment recording while preserving the cashier restriction on payment reversals.
CREATE OR REPLACE FUNCTION public.record_booking_payment(p_salon_id uuid, p_booking_id uuid, p_paid boolean, p_method text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_method public.payment_method;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.';
  end if;

  if not (
    public.has_salon_role(p_salon_id, array['cashier'::public.salon_role, 'reception'::public.salon_role])
    or public.has_salon_role(p_salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  ) then
    raise exception 'You do not have permission to record payments.';
  end if;

  if not p_paid
     and public.has_salon_role(p_salon_id, array['cashier'::public.salon_role, 'reception'::public.salon_role])
     and not public.has_salon_role(p_salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]) then
    raise exception 'Only an owner or manager can reverse a recorded payment.';
  end if;

  if p_paid then
    if p_method not in ('cash', 'visa', 'mastercard', 'card') then
      raise exception 'Choose a valid payment method.';
    end if;
    v_method := p_method::public.payment_method;
  else
    v_method := 'pay_at_salon'::public.payment_method;
  end if;

  update public.bookings
     set payment_status = (case when p_paid then 'paid' else 'unpaid' end)::public.payment_status,
         payment_method = v_method,
         paid_at = case when p_paid then now() else null end
   where id = p_booking_id and salon_id = p_salon_id;

  if not found then
    raise exception 'Booking not found for this salon.';
  end if;
end;
$function$;

-- Allow the owner-only role-management RPC to assign and maintain Reception accounts.
CREATE OR REPLACE FUNCTION public.set_staff_access_role(p_salon_id uuid, p_staff_id uuid, p_role public.salon_role)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if not public.has_salon_role(p_salon_id, array['owner'::public.salon_role]) then
    raise exception 'Only the salon owner can change team roles.';
  end if;
  if p_role not in ('manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role, 'reception'::public.salon_role) then
    raise exception 'This team role cannot be assigned.';
  end if;
  update public.staff_account_links
     set access_role = p_role
   where salon_id = p_salon_id and staff_id = p_staff_id;
  if not found then raise exception 'Team login assignment not found.'; end if;
  select s.profile_id into v_user_id from public.staff s
   where s.id = p_staff_id and s.salon_id = p_salon_id;
  if v_user_id is not null then
    update public.salon_members
       set role = p_role
     where salon_id = p_salon_id and user_id = v_user_id
       and role in ('manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role, 'reception'::public.salon_role);
  end if;
end;
$function$;
