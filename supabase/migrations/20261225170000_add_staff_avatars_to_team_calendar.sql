create or replace function public.staff_team_calendar(p_salon_id uuid, p_day date)
returns table (
  booking_id uuid, starts_at timestamptz, ends_at timestamptz, booking_status text,
  customer_name text, specialist_id uuid, specialist_name text, specialist_name_ar text,
  specialist_avatar_url text, service_names text, service_names_ar text, is_own_booking boolean
)
language plpgsql stable security definer set search_path = ''
as $function$
declare v_timezone text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if not public.has_salon_role(p_salon_id, array['staff'::public.salon_role]) then
    raise exception 'Staff access required' using errcode = '42501';
  end if;
  if not exists (select 1 from public.staff me where me.salon_id = p_salon_id and me.profile_id = auth.uid() and me.is_active = true) then
    raise exception 'Active staff profile required' using errcode = '42501';
  end if;
  select s.timezone into v_timezone from public.salons s where s.id = p_salon_id;
  if v_timezone is null then raise exception 'Salon not found' using errcode = '22023'; end if;
  return query
  select b.id, b.starts_at, b.ends_at, b.status::text, b.customer_name, st.id, st.display_name, st.display_name_ar,
    st.avatar_url,
    coalesce(string_agg(distinct bs.service_name, ', '), ''),
    coalesce(string_agg(distinct coalesce(sv.name_ar, bs.service_name), ', '), ''),
    (st.profile_id = auth.uid())
  from public.bookings b
  join public.staff st on st.id = b.staff_id and st.salon_id = b.salon_id and st.is_active = true
  left join public.booking_services bs on bs.booking_id = b.id
  left join public.services sv on sv.id = bs.service_id and sv.salon_id = b.salon_id
  where b.salon_id = p_salon_id and (b.starts_at at time zone v_timezone)::date = p_day
  group by b.id, b.starts_at, b.ends_at, b.status, b.customer_name, st.id, st.display_name, st.display_name_ar, st.avatar_url, st.profile_id
  order by b.starts_at, st.display_name;
end;
$function$;
revoke all on function public.staff_team_calendar(uuid, date) from public, anon;
grant execute on function public.staff_team_calendar(uuid, date) to authenticated;
