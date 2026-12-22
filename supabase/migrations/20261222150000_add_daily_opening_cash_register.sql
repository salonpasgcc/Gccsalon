create table if not exists public.salon_opening_cash (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  opening_date date not null,
  amount numeric(12,2) not null check (amount >= 0),
  opened_by uuid not null references auth.users(id),
  opened_at timestamptz not null default now(),
  unique (salon_id, opening_date)
);

alter table public.salon_opening_cash enable row level security;

drop policy if exists "Salon team read opening cash" on public.salon_opening_cash;
create policy "Salon team read opening cash" on public.salon_opening_cash
for select to authenticated
using (public.has_salon_role(salon_id, array['owner','manager','cashier']::public.salon_role[]));

drop policy if exists "Owner and cashier save opening cash" on public.salon_opening_cash;
create policy "Owner and cashier save opening cash" on public.salon_opening_cash
for insert to authenticated
with check (
  opened_by = (select auth.uid())
  and public.has_salon_role(salon_id, array['owner','cashier']::public.salon_role[])
  and not exists (
    select 1 from public.daily_closings dc
    where dc.salon_id = salon_opening_cash.salon_id
      and dc.closing_date = salon_opening_cash.opening_date
  )
);

grant select, insert on public.salon_opening_cash to authenticated;
