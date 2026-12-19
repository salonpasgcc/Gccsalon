revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke all on table public.staff_account_links from authenticated;
grant select, insert, update, delete on table public.staff_account_links to authenticated;
