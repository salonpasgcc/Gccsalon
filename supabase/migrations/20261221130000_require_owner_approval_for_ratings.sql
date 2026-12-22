-- Owner approval is required before customer ratings are visible publicly.
alter table public.booking_ratings
  add column status text not null default 'pending' check (status in ('pending','approved','rejected')),
  add column reviewed_by uuid references auth.users(id) on delete set null,
  add column reviewed_at timestamptz,
  add column moderation_note text;

revoke insert, update, delete on public.booking_ratings from authenticated;
grant insert (booking_id, salon_id, staff_id, customer_id, salon_rating, staff_rating, review)
  on public.booking_ratings to authenticated;
grant update (status, reviewed_by, reviewed_at, moderation_note)
  on public.booking_ratings to authenticated;

create policy "Owners can read salon ratings for moderation"
  on public.booking_ratings for select to authenticated
  using (public.has_salon_role(salon_id, array['owner']::public.salon_role[]));

create policy "Owners can moderate salon ratings"
  on public.booking_ratings for update to authenticated
  using (public.has_salon_role(salon_id, array['owner']::public.salon_role[]))
  with check (public.has_salon_role(salon_id, array['owner']::public.salon_role[]));

create or replace view public.public_booking_ratings
  with (security_barrier = true) as
  select salon_id, staff_id, salon_rating, staff_rating, review, created_at
  from public.booking_ratings
  where status = 'approved';

grant select on public.public_booking_ratings to anon, authenticated;
