create table if not exists public.booking_ratings (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  salon_id uuid not null references public.salons(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  salon_rating smallint not null check (salon_rating between 1 and 5),
  staff_rating smallint not null check (staff_rating between 1 and 5),
  review text check (review is null or char_length(review) <= 1200),
  created_at timestamptz not null default now()
);
create index if not exists booking_ratings_salon_idx on public.booking_ratings(salon_id);
create index if not exists booking_ratings_staff_idx on public.booking_ratings(staff_id);
alter table public.booking_ratings enable row level security;
create policy "Customers can read own booking ratings" on public.booking_ratings
for select to authenticated using (customer_id = (select auth.uid()));
create policy "Customers can rate completed own bookings" on public.booking_ratings
for insert to authenticated with check (
  customer_id = (select auth.uid())
  and exists (
    select 1 from public.bookings b
    where b.id = booking_ratings.booking_id
      and b.customer_id = (select auth.uid())
      and b.salon_id = booking_ratings.salon_id
      and b.staff_id = booking_ratings.staff_id
      and b.status = 'completed'::public.booking_status
  )
);
create or replace view public.public_booking_ratings
with (security_barrier = true)
as
select salon_id, staff_id, salon_rating, staff_rating, review, created_at
from public.booking_ratings;
grant select on public.public_booking_ratings to anon, authenticated;
grant select, insert on public.booking_ratings to authenticated;
