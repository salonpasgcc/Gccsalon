-- Allow cashier/receptionist accounts to maintain staff working hours and leave only.
-- They do not receive permission to edit staff profiles, service assignments, or salon services.
drop policy if exists "Cashiers can manage weekly staff hours" on public.staff_working_hours;
create policy "Cashiers can manage weekly staff hours"
on public.staff_working_hours for all to authenticated
using (public.has_salon_role(salon_id, array['cashier'::public.salon_role]))
with check (public.has_salon_role(salon_id, array['cashier'::public.salon_role]));

drop policy if exists "Cashiers can manage staff time off" on public.staff_time_off;
create policy "Cashiers can manage staff time off"
on public.staff_time_off for all to authenticated
using (public.has_salon_role(salon_id, array['cashier'::public.salon_role]))
with check (public.has_salon_role(salon_id, array['cashier'::public.salon_role]));
