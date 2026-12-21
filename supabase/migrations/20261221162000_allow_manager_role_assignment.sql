alter table public.staff_account_links drop constraint if exists staff_account_links_access_role_check;
alter table public.staff_account_links add constraint staff_account_links_access_role_check check (access_role in ('manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role));
