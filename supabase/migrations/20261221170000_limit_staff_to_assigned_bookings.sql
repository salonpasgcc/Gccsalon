-- Restrict staff accounts to appointments assigned to their own staff profile.
-- Booking payment fields are writable only through the guarded payment RPC.
revoke update on public.bookings from authenticated;
grant update (status) on public.bookings to authenticated;

-- Owners and managers retain full operational access. Cashiers can read bookings
-- and service lines for payment processing, but cannot update booking status.

drop policy if exists "Members can read bookings" on public.bookings;
create policy "Role scoped booking reads"
on public.bookings for select to authenticated
using (
  public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role, 'cashier'::public.salon_role])
  or exists (
    select 1
    from public.staff s
    where s.id = bookings.staff_id
      and s.salon_id = bookings.salon_id
      and s.profile_id = auth.uid()
      and s.is_active = true
      and public.has_salon_role(bookings.salon_id, array['staff'::public.salon_role])
  )
);

drop policy if exists "Members can update bookings" on public.bookings;
create policy "Managers and assigned staff can update bookings"
on public.bookings for update to authenticated
using (
  public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  or exists (
    select 1
    from public.staff s
    where s.id = bookings.staff_id
      and s.salon_id = bookings.salon_id
      and s.profile_id = auth.uid()
      and s.is_active = true
      and public.has_salon_role(bookings.salon_id, array['staff'::public.salon_role])
  )
)
with check (
  public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  or exists (
    select 1
    from public.staff s
    where s.id = bookings.staff_id
      and s.salon_id = bookings.salon_id
      and s.profile_id = auth.uid()
      and s.is_active = true
      and public.has_salon_role(bookings.salon_id, array['staff'::public.salon_role])
  )
);

drop policy if exists "Members can read booking service lines" on public.booking_services;
drop policy if exists "Cashiers can read booking service lines" on public.booking_services;
create policy "Role scoped booking service reads"
on public.booking_services for select to authenticated
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_services.booking_id
      and (
        public.has_salon_role(b.salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role, 'cashier'::public.salon_role])
        or exists (
          select 1
          from public.staff s
          where s.id = b.staff_id
            and s.salon_id = b.salon_id
            and s.profile_id = auth.uid()
            and s.is_active = true
            and public.has_salon_role(b.salon_id, array['staff'::public.salon_role])
        )
      )
  )
);
