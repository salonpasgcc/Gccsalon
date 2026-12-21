create or replace function public.is_active_staff_assignment(
  p_staff_id uuid,
  p_salon_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.staff s
      where s.id = p_staff_id
        and s.salon_id = p_salon_id
        and s.profile_id = (select auth.uid())
        and s.is_active = true
    )
    and public.has_salon_role(p_salon_id, array['staff'::public.salon_role]);
$function$;

revoke all on function public.is_active_staff_assignment(uuid, uuid) from public, anon;
grant execute on function public.is_active_staff_assignment(uuid, uuid) to authenticated;

drop policy if exists "Staff can read assigned bookings" on public.bookings;
create policy "Staff can read assigned bookings"
on public.bookings
for select
to authenticated
using (public.is_active_staff_assignment(staff_id, salon_id));

drop policy if exists "Staff can update status on assigned bookings" on public.bookings;
create policy "Staff can update status on assigned bookings"
on public.bookings
for update
to authenticated
using (public.is_active_staff_assignment(staff_id, salon_id))
with check (public.is_active_staff_assignment(staff_id, salon_id));

drop policy if exists "Staff can read assigned booking service lines" on public.booking_services;
create policy "Staff can read assigned booking service lines"
on public.booking_services
for select
to authenticated
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_services.booking_id
      and public.is_active_staff_assignment(b.staff_id, b.salon_id)
  )
);

drop policy if exists "Staff can read own time off" on public.staff_time_off;
create policy "Staff can read own time off"
on public.staff_time_off
for select
to authenticated
using (public.is_active_staff_assignment(staff_id, salon_id));
