create or replace function public.set_salon_member_permission_overrides(p_salon_id uuid,p_user_id uuid,p_overrides jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_actor_name text; v_target_role public.salon_role; v_before jsonb; v_after jsonb;
begin
  if not public.has_salon_role(p_salon_id,array['owner'::public.salon_role]) then raise exception 'Only the salon owner can change permissions.' using errcode='42501'; end if;
  if jsonb_typeof(p_overrides)<>'object' then raise exception 'Invalid permission settings.'; end if;
  select role into v_target_role from public.salon_members where salon_id=p_salon_id and user_id=p_user_id;
  if not found then raise exception 'Team account not found.'; end if;
  if v_target_role='owner'::public.salon_role then raise exception 'Owner access is locked and cannot be changed.'; end if;
  if v_target_role='staff'::public.salon_role and p_overrides <> '{}'::jsonb then raise exception 'Service staff access is controlled by assigned services and the staff portal.'; end if;
  if exists(select 1 from jsonb_each(p_overrides) e
    where e.key not in ('bookings_view','bookings_manage','payments_manage','schedule_manage','services_manage','staff_manage','customers_manage','finance_view','expenses_manage','daily_closing_manage','reviews_manage','activity_view','settings_manage','gallery_manage')
      or jsonb_typeof(e.value) not in ('boolean','null')
      or (e.key in ('reviews_manage','activity_view','settings_manage','gallery_manage') and e.value='true'::jsonb))
  then raise exception 'Unknown permission or permission reserved for the salon owner.'; end if;
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_before from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  delete from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  insert into public.salon_member_permission_overrides(salon_id,user_id,permission_key,is_allowed)
  select p_salon_id,p_user_id,e.key,(e.value#>>'{}')::boolean from jsonb_each(p_overrides) e where jsonb_typeof(e.value)='boolean';
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_after from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  select full_name into v_actor_name from public.profiles where id=auth.uid();
  insert into public.activity_logs(salon_id,actor_user_id,actor_name,actor_role,action,entity_table,record_id,record_label,before_data,after_data)
  values(p_salon_id,auth.uid(),coalesce(v_actor_name,'Salon owner'),'owner','UPDATE','salon_members',p_user_id::text,
    (select coalesce(full_name,'Team member') from public.profiles where id=p_user_id),
    jsonb_build_object('permission_overrides',v_before),jsonb_build_object('permission_overrides',v_after));
end;
$$;
revoke all on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) from public, anon;
grant execute on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) to authenticated;
