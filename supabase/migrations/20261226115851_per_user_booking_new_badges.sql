create table if not exists public.booking_new_views (
  salon_id uuid not null references public.salons(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (booking_id, user_id)
);

create index if not exists booking_new_views_salon_user_idx
  on public.booking_new_views (salon_id, user_id);

alter table public.booking_new_views enable row level security;

revoke all on public.booking_new_views from anon, public;
grant select, insert, update on public.booking_new_views to authenticated;

create policy "Users can read their own booking views"
  on public.booking_new_views for select to authenticated
  using (user_id = auth.uid() and public.is_salon_member(salon_id));

create policy "Users can record their own booking views"
  on public.booking_new_views for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_salon_member(salon_id)
    and exists (
      select 1 from public.bookings b
      where b.id = booking_new_views.booking_id
        and b.salon_id = booking_new_views.salon_id
    )
  );

create policy "Users can update their own booking views"
  on public.booking_new_views for update to authenticated
  using (user_id = auth.uid() and public.is_salon_member(salon_id))
  with check (
    user_id = auth.uid()
    and public.is_salon_member(salon_id)
    and exists (
      select 1 from public.bookings b
      where b.id = booking_new_views.booking_id
        and b.salon_id = booking_new_views.salon_id
    )
  );