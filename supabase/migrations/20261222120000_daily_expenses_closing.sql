-- Daily expenses and immutable owner-confirmed register closing.
create table if not exists public.salon_expenses (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  expense_date date not null,
  category text not null check (category in ('Rent','Salaries','Supplies','Utilities','Maintenance','Marketing','Transport','Other')),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash','card','bank_transfer')),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists salon_expenses_salon_date_idx
  on public.salon_expenses (salon_id, expense_date desc);

alter table public.salon_expenses enable row level security;

create table if not exists public.daily_closings (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  closing_date date not null,
  opening_cash numeric(12,2) not null check (opening_cash >= 0),
  cash_collected numeric(12,2) not null default 0,
  card_collected numeric(12,2) not null default 0,
  cash_expenses numeric(12,2) not null default 0,
  card_expenses numeric(12,2) not null default 0,
  total_expenses numeric(12,2) not null default 0,
  expected_cash numeric(12,2) not null default 0,
  actual_cash numeric(12,2) not null check (actual_cash >= 0),
  cash_difference numeric(12,2) not null default 0,
  net_sales numeric(12,2) not null default 0,
  notes text,
  closed_by uuid not null default auth.uid() references auth.users(id),
  closed_at timestamptz not null default now(),
  unique (salon_id, closing_date)
);

alter table public.daily_closings enable row level security;

create policy "Owners and managers read salon expenses"
on public.salon_expenses for select to authenticated
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Owners and managers add expenses before closing"
on public.salon_expenses for insert to authenticated
with check (
  public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[])
  and created_by = (select auth.uid())
  and not exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = salon_expenses.salon_id
      and dc.closing_date = salon_expenses.expense_date
  )
);

create policy "Owners and managers edit expenses before closing"
on public.salon_expenses for update to authenticated
using (
  public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[])
  and not exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = salon_expenses.salon_id
      and dc.closing_date = salon_expenses.expense_date
  )
)
with check (
  public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[])
  and not exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = salon_expenses.salon_id
      and dc.closing_date = salon_expenses.expense_date
  )
);

create policy "Owners and managers delete expenses before closing"
on public.salon_expenses for delete to authenticated
using (
  public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[])
  and not exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = salon_expenses.salon_id
      and dc.closing_date = salon_expenses.expense_date
  )
);



create policy "Owners read daily closings"
on public.daily_closings for select to authenticated
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));


create or replace function public.prevent_expense_changes_after_closing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $expense_trigger$
declare
  v_salon_id uuid;
  v_expense_date date;
begin
  if tg_op = 'DELETE' then
    v_salon_id := old.salon_id;
    v_expense_date := old.expense_date;
  else
    v_salon_id := new.salon_id;
    v_expense_date := new.expense_date;
  end if;
  perform 1 from public.salons where id = v_salon_id for update;
  if (tg_op = 'DELETE' or tg_op = 'UPDATE') and exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = old.salon_id and dc.closing_date = old.expense_date
  ) then
    raise exception 'Expenses cannot be changed after the daily closing is confirmed';
  end if;
  if tg_op <> 'DELETE' and exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = new.salon_id and dc.closing_date = new.expense_date
  ) then
    raise exception 'Expenses cannot be changed after the daily closing is confirmed';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$expense_trigger$;

revoke all on function public.prevent_expense_changes_after_closing() from public;
drop trigger if exists prevent_expense_changes_after_closing on public.salon_expenses;
create trigger prevent_expense_changes_after_closing
before insert or update or delete on public.salon_expenses
for each row execute function public.prevent_expense_changes_after_closing();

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
    coalesce(sum(case when payment_method in ('card','visa','mastercard','online') then total else 0 end), 0)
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

grant select, insert, update, delete on public.salon_expenses to authenticated;
grant select on public.daily_closings to authenticated;
