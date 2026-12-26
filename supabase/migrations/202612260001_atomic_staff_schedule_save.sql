create or replace function public.save_staff_schedule(
  p_salon_id uuid,
  p_staff_id uuid,
  p_schedule jsonb,
  p_service_ids uuid[] default null,
  p_manage_assignments boolean default false
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_day jsonb;
  v_weekday integer := 0;
  v_start time;
  v_end time;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.has_salon_permission(p_salon_id, 'schedule_manage') then
    raise exception 'Schedule management permission required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.staff st
    where st.id = p_staff_id and st.salon_id = p_salon_id and st.is_active = true
  ) then
    raise exception 'Active staff member not found' using errcode = '22023';
  end if;

  if jsonb_typeof(p_schedule) <> 'array' or jsonb_array_length(p_schedule) <> 7 then
    raise exception 'A complete seven-day schedule is required' using errcode = '22023';
  end if;

  delete from public.staff_working_hours
  where salon_id = p_salon_id and staff_id = p_staff_id;

  for v_day in select value from jsonb_array_elements(p_schedule)
  loop
    v_start := coalesce(nullif(v_day->>'start_time', '')::time, time '09:00');
    v_end := coalesce(nullif(v_day->>'end_time', '')::time, time '18:00');

    if coalesce((v_day->>'is_day_off')::boolean, false) = false and v_end <= v_start then
      raise exception 'End time must be later than start time' using errcode = '22023';
    end if;

    insert into public.staff_working_hours (
      salon_id, staff_id, weekday, start_time, end_time, is_day_off
    ) values (
      p_salon_id, p_staff_id, v_weekday, v_start, v_end,
      coalesce((v_day->>'is_day_off')::boolean, false)
    );
    v_weekday := v_weekday + 1;
  end loop;

  if p_manage_assignments then
    if not public.has_salon_role(p_salon_id, array['owner'::public.salon_role, 'manager'::public.salon_role]) then
      raise exception 'Only owner or manager can change service assignments' using errcode = '42501';
    end if;

    if coalesce(cardinality(p_service_ids), 0) > 0 and exists (
      select 1 from unnest(p_service_ids) requested(service_id)
      where not exists (
        select 1 from public.services sv
        where sv.id = requested.service_id and sv.salon_id = p_salon_id and sv.is_active = true
      )
    ) then
      raise exception 'One or more selected services are unavailable' using errcode = '22023';
    end if;

    delete from public.staff_services
    where salon_id = p_salon_id and staff_id = p_staff_id;

    if coalesce(cardinality(p_service_ids), 0) > 0 then
      insert into public.staff_services (salon_id, staff_id, service_id)
      select p_salon_id, p_staff_id, requested.service_id
      from unnest(p_service_ids) requested(service_id);
    end if;
  end if;
end;
$function$;

revoke all on function public.save_staff_schedule(uuid, uuid, jsonb, uuid[], boolean) from public, anon;
grant execute on function public.save_staff_schedule(uuid, uuid, jsonb, uuid[], boolean) to authenticated;
