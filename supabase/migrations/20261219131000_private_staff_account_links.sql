create table if not exists public.staff_account_links (
  staff_id uuid primary key references public.staff(id) on delete cascade,
  salon_id uuid not null references public.salons(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists staff_account_links_salon_email_key on public.staff_account_links (salon_id, lower(email));
alter table public.staff_account_links enable row level security;
revoke all on public.staff_account_links from public, anon;
grant select, insert, update, delete on public.staff_account_links to authenticated;
drop policy if exists "Owners and managers can manage staff account links" on public.staff_account_links;
create policy "Owners and managers can manage staff account links"
on public.staff_account_links for all to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]))
with check (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));

create or replace function public.claim_staff_account(p_salon_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmed_at timestamptz;
  v_staff_id uuid;
  v_staff_name text;
  v_existing_role public.salon_role;
begin
  if v_user_id is null then raise exception 'Sign in before linking a staff account.'; end if;
  select u.email, u.email_confirmed_at into v_email, v_confirmed_at from auth.users u where u.id = v_user_id;
  if v_email is null or v_confirmed_at is null then raise exception 'Verify your email address before staff access can be activated.'; end if;
  select sm.role into v_existing_role from public.salon_members sm where sm.salon_id = p_salon_id and sm.user_id = v_user_id;
  if v_existing_role in ('owner'::public.salon_role, 'manager'::public.salon_role) then raise exception 'This account already has management access.'; end if;
  select s.id, s.display_name into v_staff_id, v_staff_name
    from public.staff s join public.staff_account_links l on l.staff_id = s.id and l.salon_id = s.salon_id
   where s.salon_id = p_salon_id and lower(l.email) = lower(v_email)
     and s.is_active = true and (s.profile_id is null or s.profile_id = v_user_id)
   for update of s;
  if v_staff_id is null then raise exception 'No active staff profile is assigned to this verified email. Ask the salon owner to add your email to your staff profile.'; end if;
  insert into public.profiles (id, full_name) values (v_user_id, v_staff_name) on conflict (id) do nothing;
  update public.staff set profile_id = v_user_id where id = v_staff_id and salon_id = p_salon_id;
  insert into public.salon_members (salon_id, user_id, role, is_active)
  values (p_salon_id, v_user_id, 'staff'::public.salon_role, true)
  on conflict (salon_id, user_id) do update set role = 'staff'::public.salon_role, is_active = true
  where public.salon_members.role = 'staff'::public.salon_role;
  if not exists (select 1 from public.salon_members sm where sm.salon_id = p_salon_id and sm.user_id = v_user_id and sm.role = 'staff'::public.salon_role and sm.is_active = true) then
    raise exception 'This account cannot be assigned as staff.';
  end if;
  return v_staff_id;
end;
$$;
revoke all on function public.claim_staff_account(uuid) from public, anon;
grant execute on function public.claim_staff_account(uuid) to authenticated;
alter table public.staff drop column if exists login_email;
