-- Restrict direct API execution of internal trigger code and owner-only close RPC.
revoke all on function public.prevent_expense_changes_after_closing() from public, anon, authenticated;
revoke all on function public.close_salon_day(uuid, date, numeric, numeric, text) from public, anon;
grant execute on function public.close_salon_day(uuid, date, numeric, numeric, text) to authenticated;
