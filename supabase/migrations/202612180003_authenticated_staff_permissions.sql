-- Restore authenticated staff write privileges; RLS policies remain the authorization gate.
-- Anonymous customers can create bookings only through create_public_booking().
grant insert, update, delete on public.bookings to authenticated;
grant insert, update, delete on public.customers to authenticated;
