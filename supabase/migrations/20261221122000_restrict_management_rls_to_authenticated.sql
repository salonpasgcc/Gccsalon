-- Restrict management-only RLS policies to signed-in users.
-- Their has_salon_role checks remain the source of owner/manager authorization.
ALTER POLICY "Members can manage customers" ON public.customers TO authenticated;
ALTER POLICY "Owners can manage membership" ON public.salon_members TO authenticated;
ALTER POLICY "Managers can update salon profile" ON public.salons TO authenticated;
ALTER POLICY "Managers can manage services" ON public.services TO authenticated;
ALTER POLICY "Managers can manage staff" ON public.staff TO authenticated;
ALTER POLICY "Managers can manage staff service assignments" ON public.staff_services TO authenticated;
ALTER POLICY "Managers can manage staff time off" ON public.staff_time_off TO authenticated;
ALTER POLICY "Managers can manage weekly staff hours" ON public.staff_working_hours TO authenticated;
