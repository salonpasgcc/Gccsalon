-- Public availability lookup. Final booking creation still revalidates all constraints.
create or replace function public.get_public_available_slots(
  p_salon_slug text,
  p_service_ids uuid[],
  p_date date,
  p_staff_id uuid default null
)
returns table(starts_at timestamptz, staff_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons%rowtype;
  v_duration integer;
  v_service_count integer;
begin
  if p_date is null or p_service_ids is null or cardinality(p_service_ids) = 0
     or cardinality(p_service_ids) > 8 then
    raise exception 'Choose a date and between 1 and 8 services';
  end if;

  select * into v_salon from public.salons
  where slug = p_salon_slug and is_active = true;
  if not found then raise exception 'Salon is unavailable'; end if;

  select count(*), coalesce(sum(duration_minutes), 0)
    into v_service_count, v_duration
  from public.services
  where salon_id = v_salon.id and id = any(p_service_ids) and is_active = true;
  if v_service_count <> cardinality(p_service_ids) then
    raise exception 'One or more selected services are unavailable';
  end if;

  return query
  with slots as (
    select generated.local_start,
           generated.local_start at time zone v_salon.timezone as slot_start,
           (generated.local_start + make_interval(mins => v_duration)) at time zone v_salon.timezone as slot_end
    from generate_series(
      p_date::timestamp + v_salon.opening_time,
      p_date::timestamp + v_salon.closing_time - make_interval(mins => v_duration),
      interval '30 minutes'
    ) as generated(local_start)
  )
  select slots.slot_start, chosen.id
  from slots
  cross join lateral (
    select st.id
    from public.staff st
    where st.salon_id = v_salon.id and st.is_active = true
      and (p_staff_id is null or st.id = p_staff_id)
      and not exists (
        select 1 from unnest(p_service_ids) requested(id)
        where not exists (
          select 1 from public.staff_services ss
          where ss.salon_id = v_salon.id and ss.staff_id = st.id and ss.service_id = requested.id
        )
      )
      and exists (
        select 1 from public.staff_working_hours wh
        where wh.salon_id = v_salon.id and wh.staff_id = st.id
          and wh.weekday = extract(dow from slots.local_start)::integer
          and wh.is_day_off = false
          and slots.local_start::time >= wh.start_time
          and (slots.local_start + make_interval(mins => v_duration))::time <= wh.end_time
      )
      and not exists (
        select 1 from public.staff_time_off off
        where off.salon_id = v_salon.id and off.staff_id = st.id
          and tstzrange(off.starts_at, off.ends_at, '[)') && tstzrange(slots.slot_start, slots.slot_end, '[)')
      )
      and not exists (
        select 1 from public.bookings b
        where b.staff_id = st.id and b.status not in ('cancelled', 'no_show')
          and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(slots.slot_start, slots.slot_end, '[)')
      )
    order by st.rating desc, st.id
    limit 1
  ) chosen
  where slots.slot_start > now()
  order by slots.slot_start;
end;
$$;

revoke all on function public.get_public_available_slots(text, uuid[], date, uuid) from public;
grant execute on function public.get_public_available_slots(text, uuid[], date, uuid) to anon, authenticated;
