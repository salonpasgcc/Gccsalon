-- Hide internal auth user identifiers on staff profiles from API clients.
-- The public roster remains readable through explicitly granted public columns.
revoke select on table public.staff from anon, authenticated;
grant select (
  id, salon_id, display_name, display_name_ar, role_title, role_title_ar,
  bio, avatar_url, rating, is_active, created_at
) on table public.staff to anon, authenticated;

-- Expose only a boolean account-link state to the owning salon's owner.
create or replace function public.get_staff_account_link_status(p_salon_id uuid)
returns table (staff_id uuid, is_linked boolean)
language sql
stable
security definer
set search_path = ''
as $function$
  select s.id, (s.profile_id is not null) as is_linked
  from public.staff s
  where s.salon_id = p_salon_id
    and (select auth.uid()) is not null
    and public.has_salon_role(p_salon_id, array['owner'::public.salon_role]);
$function$;

revoke all on function public.get_staff_account_link_status(uuid) from public, anon;
grant execute on function public.get_staff_account_link_status(uuid) to authenticated;
