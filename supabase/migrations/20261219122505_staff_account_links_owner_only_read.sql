-- Restrict staff account email links to salon owners only.
-- Managers must not be able to read staff login email addresses.
drop policy if exists "Owners and managers can read staff account links"
  on public.staff_account_links;

create policy "Owners can read staff account links"
  on public.staff_account_links
  for select
  to authenticated
  using (
    public.has_salon_role(salon_id, array['owner'::public.salon_role])
  );
