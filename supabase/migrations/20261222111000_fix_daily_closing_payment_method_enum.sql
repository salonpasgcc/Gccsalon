create or replace function public.close_salon_day(
  p_salon_id uuid,
  p_closing_date date,
  p_opening_cash numeric,
  p_actual_cash numeric,
  p_notes text default null
)
returns public.daily_closings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timezone text;
  v_cash numeric(12,2) := 0;
  v_card numeric(12,2) := 0;
  v_cash_expenses numeric(12,2) := 0;
  v_card_expenses numeric(12,2) := 0;
  v_expected_cash numeric(12,2) := 0;
  v_total_expenses numeric(12,2) := 0;
  v_result public.daily_closings%rowtype;
begin
  if (select auth.uid()) is null
     or not public.has_salon_role(p_salon_id, array['owner']::public.salon_role[]) then
    raise exception 'Only the salon owner can close the day';
  end if;
  if p_closing_date is null or p_opening_cash is null or p_actual_cash is null
     or p_opening_cash < 0 or p_actual_cash < 0 then
    raise exception 'Enter a valid closing date and non-negative cash amounts';
  end if;

  select timezone into v_timezone
  from public.salons
  where id = p_salon_id and is_active = true
  for update;
  if not found then raise exception 'Salon is unavailable'; end if;
  if p_closing_date > (now() at time zone v_timezone)::date then
    raise exception 'A future date cannot be closed';
  end if;

  select
    coalesce(sum(case when payment_method = 'cash' then total else 0 end), 0),
    coalesce(sum(case when payment_method in ('card','visa','mastercard') then total else 0 end), 0)
  into v_cash, v_card
  from public.bookings
  where salon_id = p_salon_id
    and payment_status = 'paid'
    and (coalesce(paid_at, starts_at) at time zone v_timezone)::date = p_closing_date;

  select
    coalesce(sum(case when payment_method = 'cash' then amount else 0 end), 0),
    coalesce(sum(case when payment_method in ('card','bank_transfer') then amount else 0 end), 0)
  into v_cash_expenses, v_card_expenses
  from public.salon_expenses
  where salon_id = p_salon_id and expense_date = p_closing_date;

  v_total_expenses := v_cash_expenses + v_card_expenses;
  v_expected_cash := p_opening_cash + v_cash - v_cash_expenses;

  insert into public.daily_closings (
    salon_id, closing_date, opening_cash, cash_collected, card_collected,
    cash_expenses, card_expenses, total_expenses, expected_cash,
    actual_cash, cash_difference, net_sales, notes, closed_by
  ) values (
    p_salon_id, p_closing_date, p_opening_cash, v_cash, v_card,
    v_cash_expenses, v_card_expenses, v_total_expenses, v_expected_cash,
    p_actual_cash, p_actual_cash - v_expected_cash, v_cash + v_card - v_total_expenses,
    nullif(trim(p_notes), ''), (select auth.uid())
  )
  returning * into v_result;

  return v_result;
end;
$$;

revoke all on function public.close_salon_day(uuid, date, numeric, numeric, text) from public;
grant execute on function public.close_salon_day(uuid, date, numeric, numeric, text) to authenticated;
