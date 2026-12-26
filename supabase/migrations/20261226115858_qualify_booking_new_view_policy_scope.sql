drop policy if exists "Users can record their own booking views" on public.booking_new_views;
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

drop policy if exists "Users can update their own booking views" on public.booking_new_views;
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