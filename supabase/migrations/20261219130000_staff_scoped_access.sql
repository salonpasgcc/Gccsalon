-- Staff account linking and least-privilege access.
alter table public.staff add column if not exists login_email text;
create unique index if not exists staff_salon_login_email_key
  on public.staff (salon_id, lower(login_email))
  where login_email is not null;

create or replace function public.claim_staff_account(p_salon_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmed_at timestamptz;
  v_staff_id uuid;
  v_staff_name text;
  v_existing_role public.salon_role;
begin
  if v_user_id is null then
    raise exception 'Sign in before linking a staff account.';
  end if;

  select u.email, u.email_confirmed_at
    into v_email, v_confirmed_at
    from auth.users u
   where u.id = v_user_id;

  if v_email is null or v_confirmed_at is null then
    raise exception 'Verify your email address before staff access can be activated.';
  end if;

  select sm.role into v_existing_role
    from public.salon_members sm
   where sm.salon_id = p_salon_id and sm.user_id = v_user_id;

  if v_existing_role in ('owner'::public.salon_role, 'manager'::public.salon_role) then
    raise exception 'This account already has management access.';
  end if;

  select s.id, s.display_name
    into v_staff_id, v_staff_name
    from public.staff s
   where s.salon_id = p_salon_id
     and lower(s.login_email) = lower(v_email)
     and s.is_active = true
     and (s.profile_id is null or s.profile_id = v_user_id)
   for update;

  if v_staff_id is null then
    raise exception 'No active staff profile is assigned to this verified email. Ask the salon owner to add your email to your staff profile.';
  end if;

  insert into public.profiles (id, full_name)
  values (v_user_id, v_staff_name)
  on conflict (id) do nothing;

  update public.staff
     set profile_id = v_user_id
   where id = v_staff_id and salon_id = p_salon_id;

  insert into public.salon_members (salon_id, user_id, role, is_active)
  values (p_salon_id, v_user_id, 'staff'::public.salon_role, true)
  on conflict (salon_id, user_id) do update
    set role = 'staff'::public.salon_role, is_active = true
    where public.salon_members.role = 'staff'::public.salon_role;

  if not exists (
    select 1 from public.salon_members sm
     where sm.salon_id = p_salon_id and sm.user_id = v_user_id
       and sm.role = 'staff'::public.salon_role and sm.is_active = true
  ) then
    raise exception 'This account cannot be assigned as staff.';
  end if;

  return v_staff_id;
end;
$$;

revoke all on function public.claim_staff_account(uuid) from public, anon;
grant execute on function public.claim_staff_account(uuid) to authenticated;

create or replace function public.sync_staff_membership_active()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.profile_id is not null and old.is_active is distinct from new.is_active then
    update public.salon_members
       set is_active = new.is_active
     where salon_id = new.salon_id and user_id = new.profile_id
       and role = 'staff'::public.salon_role;
  end if;
  return new;
end;
$$;

drop trigger if exists staff_sync_membership_active on public.staff;
create trigger staff_sync_membership_active
after update of is_active on public.staff
for each row execute function public.sync_staff_membership_active();

create or replace function public.guard_staff_booking_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if public.has_salon_role(old.salon_id, array['staff'::public.salon_role])
     and not public.has_salon_role(old.salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]) then
    if not exists (
      select 1 from public.staff s
       where s.id = old.staff_id and s.salon_id = old.salon_id
         and s.profile_id = auth.uid() and s.is_active = true
    ) then
      raise exception 'Staff can only update their own assigned bookings.';
    end if;

    if (to_jsonb(new) - 'status' - 'updated_at')
       is distinct from
       (to_jsonb(old) - 'status' - 'updated_at') then
      raise exception 'Staff can only update the booking status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists staff_booking_update_guard on public.bookings;
create trigger staff_booking_update_guard
before update on public.bookings
for each row execute function public.guard_staff_booking_update();

-- Replace broad member policies with role- and assignment-scoped policies.
drop policy if exists "Members can read bookings" on public.bookings;
drop policy if exists "Members can create bookings" on public.bookings;
drop policy if exists "Members can update bookings" on public.bookings;

create policy "Owners and managers can read salon bookings"
on public.bookings for select to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));

create policy "Staff can read assigned bookings"
on public.bookings for select to authenticated
using (
  public.has_salon_role(salon_id, array['staff'::public.salon_role])
  and exists (
    select 1 from public.staff s
     where s.id = bookings.staff_id and s.salon_id = bookings.salon_id
       and s.profile_id = (select auth.uid()) and s.is_active = true
  )
);

create policy "Owners and managers can create bookings"
on public.bookings for insert to authenticated
with check (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));

create policy "Owners and managers can update bookings"
on public.bookings for update to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]))
with check (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));

create policy "Staff can update status on assigned bookings"
on public.bookings for update to authenticated
using (
  public.has_salon_role(salon_id, array['staff'::public.salon_role])
  and exists (
    select 1 from public.staff s
     where s.id = bookings.staff_id and s.salon_id = bookings.salon_id
       and s.profile_id = (select auth.uid()) and s.is_active = true
  )
)
with check (
  public.has_salon_role(salon_id, array['staff'::public.salon_role])
  and exists (
    select 1 from public.staff s
     where s.id = bookings.staff_id and s.salon_id = bookings.salon_id
       and s.profile_id = (select auth.uid()) and s.is_active = true
  )
);

drop policy if exists "Members can manage booking service lines" on public.booking_services;
drop policy if exists "Members can read booking service lines" on public.booking_services;

create policy "Owners and managers can manage booking service lines"
on public.booking_services for all to authenticated
using (
  exists (
    select 1 from public.bookings b
     where b.id = booking_services.booking_id
       and public.has_salon_role(b.salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  )
)
with check (
  exists (
    select 1 from public.bookings b
     where b.id = booking_services.booking_id
       and public.has_salon_role(b.salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role])
  )
);

create policy "Staff can read assigned booking service lines"
on public.booking_services for select to authenticated
using (
  exists (
    select 1 from public.bookings b
    join public.staff s on s.id = b.staff_id and s.salon_id = b.salon_id
     where b.id = booking_services.booking_id
       and s.profile_id = (select auth.uid()) and s.is_active = true
       and public.has_salon_role(b.salon_id, array['staff'::public.salon_role])
  )
);

drop policy if exists "Members can read customers" on public.customers;
create policy "Owners and managers can read customers"
on public.customers for select to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));

drop policy if exists "Members can read staff time off" on public.staff_time_off;
create policy "Owners and managers can read staff time off"
on public.staff_time_off for select to authenticated
using (public.has_salon_role(salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]));
create policy "Staff can read own time off"
on public.staff_time_off for select to authenticated
using (
  public.has_salon_role(salon_id, array['staff'::public.salon_role])
  and exists (
    select 1 from public.staff s
     where s.id = staff_time_off.staff_id and s.salon_id = staff_time_off.salon_id
       and s.profile_id = (select auth.uid()) and s.is_active = true
  )
);

create policy "Staff can read own staff profile"
on public.staff for select to authenticated
using (profile_id = (select auth.uid()) and is_active = true);
