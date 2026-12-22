-- Add leading-column indexes for the remaining foreign keys flagged by Supabase.
CREATE INDEX IF NOT EXISTS staff_services_service_id_idx
  ON public.staff_services (service_id);

CREATE INDEX IF NOT EXISTS staff_time_off_staff_id_idx
  ON public.staff_time_off (staff_id);

CREATE INDEX IF NOT EXISTS staff_working_hours_staff_id_idx
  ON public.staff_working_hours (staff_id);
