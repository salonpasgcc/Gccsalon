-- Harden public booking ratings access.
-- Public users may read approved reviews only; only authenticated customers
-- may submit their own ratings, and salon owners may moderate them via RLS.

ALTER VIEW public.public_booking_ratings
  SET (security_invoker = true);

REVOKE ALL PRIVILEGES ON TABLE public.public_booking_ratings
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.public_booking_ratings
  TO anon, authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.booking_ratings
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.booking_ratings TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.booking_ratings TO authenticated;

DROP POLICY IF EXISTS "Public can read approved salon ratings"
  ON public.booking_ratings;
CREATE POLICY "Public can read approved salon ratings"
  ON public.booking_ratings
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');
