-- Add covering indexes for foreign keys flagged by Supabase performance advisors.
-- Existing primary/unique indexes already cover the other side of each composite key.
CREATE INDEX IF NOT EXISTS bookings_customer_id_idx
  ON public.bookings (customer_id);

CREATE INDEX IF NOT EXISTS salon_members_user_id_idx
  ON public.salon_members (user_id);

CREATE INDEX IF NOT EXISTS staff_profile_id_idx
  ON public.staff (profile_id);

CREATE INDEX IF NOT EXISTS booking_services_service_id_idx
  ON public.booking_services (service_id);

CREATE INDEX IF NOT EXISTS staff_services_salon_service_idx
  ON public.staff_services (salon_id, service_id);

CREATE INDEX IF NOT EXISTS staff_time_off_salon_staff_idx
  ON public.staff_time_off (salon_id, staff_id);

CREATE INDEX IF NOT EXISTS staff_working_hours_salon_staff_weekday_idx
  ON public.staff_working_hours (salon_id, staff_id, weekday);
