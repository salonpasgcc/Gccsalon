drop policy if exists "Owners and managers can manage staff account links" on public.staff_account_links;
create policy "Owners and managers can read staff account links"
on public.staff_account_links for select to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));
create policy "Owners can manage staff account links"
on public.staff_account_links for all to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role]))
with check (public.has_salon_role(salon_id, array['owner'::public.salon_role]));

create or replace function public.guard_staff_account_fields()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if current_user <> 'postgres'
     and (old.profile_id is distinct from new.profile_id or old.is_active is distinct from new.is_active)
     and not public.has_salon_role(old.salon_id, array['owner'::public.salon_role]) then
    raise exception 'Only the salon owner can link, activate, or deactivate staff accounts.';
  end if;
  return new;
end;
$$;
drop trigger if exists staff_account_fields_guard on public.staff;
create trigger staff_account_fields_guard before update on public.staff
for each row execute function public.guard_staff_account_fields();
