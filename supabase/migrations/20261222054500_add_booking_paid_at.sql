alter table public.bookings add column if not exists paid_at timestamptz;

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
  v_method public.payment_method;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.';
  end if;

  if not (
    public.has_salon_role(p_salon_id, array['cashier'::public.salon_role])
    or public.has_salon_role(p_salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  ) then
    raise exception 'You do not have permission to record payments.';
  end if;

  if not p_paid
     and public.has_salon_role(p_salon_id, array['cashier'::public.salon_role])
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

revoke all on function public.record_booking_payment(uuid, uuid, boolean, text) from public, anon;
grant execute on function public.record_booking_payment(uuid, uuid, boolean, text) to authenticated;
