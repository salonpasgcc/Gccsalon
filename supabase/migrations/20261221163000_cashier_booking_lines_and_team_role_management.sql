drop policy if exists "Cashiers can read booking service lines" on public.booking_services;
create policy "Cashiers can read booking service lines"
on public.booking_services for select to authenticated
using (
  exists (
    select 1 from public.bookings b
    where b.id = booking_services.booking_id
      and public.has_salon_role(b.salon_id, array['cashier'::public.salon_role])
  )
);

create or replace function public.set_staff_access_role(
  p_salon_id uuid,
  p_staff_id uuid,
  p_role public.salon_role
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if not public.has_salon_role(p_salon_id, array['owner'::public.salon_role]) then
    raise exception 'Only the salon owner can change team roles.';
  end if;
  if p_role not in ('manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role) then
    raise exception 'This team role cannot be assigned.';
  end if;
  update public.staff_account_links
     set access_role = p_role
   where salon_id = p_salon_id and staff_id = p_staff_id;
  if not found then raise exception 'Team login assignment not found.'; end if;
  select s.profile_id into v_user_id from public.staff s
   where s.id = p_staff_id and s.salon_id = p_salon_id;
  if v_user_id is not null then
    update public.salon_members
       set role = p_role
     where salon_id = p_salon_id and user_id = v_user_id
       and role in ('manager'::public.salon_role, 'staff'::public.salon_role, 'cashier'::public.salon_role);
  end if;
end;
$function$;

revoke all on function public.set_staff_access_role(uuid, uuid, public.salon_role) from public, anon;
grant execute on function public.set_staff_access_role(uuid, uuid, public.salon_role) to authenticated;
