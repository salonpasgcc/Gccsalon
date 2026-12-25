-- Reception has exactly the same database permissions as Cashier.
ALTER TABLE public.staff_account_links DROP CONSTRAINT IF EXISTS staff_account_links_access_role_check;
ALTER TABLE public.staff_account_links ADD CONSTRAINT staff_account_links_access_role_check CHECK (access_role = ANY (ARRAY['manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role, 'reception'::public.salon_role]));

DROP POLICY IF EXISTS "Cashiers can read booking service lines" ON public.booking_services;
CREATE POLICY "Cashiers and reception can read booking service lines" ON public.booking_services FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_services.booking_id AND public.has_salon_role(b.salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role])));

DROP POLICY IF EXISTS "Cashiers can read salon bookings" ON public.bookings;
CREATE POLICY "Cashiers and reception can read salon bookings" ON public.bookings FOR SELECT TO authenticated USING (public.has_salon_role(salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role]));

DROP POLICY IF EXISTS "Owner and cashier save opening cash" ON public.salon_opening_cash;
CREATE POLICY "Owner cashier and reception save opening cash" ON public.salon_opening_cash FOR INSERT TO authenticated WITH CHECK (opened_by = (SELECT auth.uid()) AND public.has_salon_role(salon_id, ARRAY['owner'::public.salon_role, 'cashier'::public.salon_role, 'reception'::public.salon_role]) AND NOT EXISTS (SELECT 1 FROM public.daily_closings dc WHERE dc.salon_id = salon_opening_cash.salon_id AND dc.closing_date = salon_opening_cash.opening_date));

DROP POLICY IF EXISTS "Salon team read opening cash" ON public.salon_opening_cash;
CREATE POLICY "Salon team read opening cash" ON public.salon_opening_cash FOR SELECT TO authenticated USING (public.has_salon_role(salon_id, ARRAY['owner'::public.salon_role, 'manager'::public.salon_role, 'cashier'::public.salon_role, 'reception'::public.salon_role]));

DROP POLICY IF EXISTS "Cashiers can manage staff time off" ON public.staff_time_off;
CREATE POLICY "Cashiers and reception can manage staff time off" ON public.staff_time_off FOR ALL TO authenticated USING (public.has_salon_role(salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role])) WITH CHECK (public.has_salon_role(salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role]));

DROP POLICY IF EXISTS "Cashiers can manage weekly staff hours" ON public.staff_working_hours;
CREATE POLICY "Cashiers and reception can manage weekly staff hours" ON public.staff_working_hours FOR ALL TO authenticated USING (public.has_salon_role(salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role])) WITH CHECK (public.has_salon_role(salon_id, ARRAY['cashier'::public.salon_role, 'reception'::public.salon_role]));
