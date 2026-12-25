create or replace function public.salon_role_default_permissions(p_role public.salon_role)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_role
    when 'owner' then jsonb_build_object('bookings_view',true,'bookings_manage',true,'payments_manage',true,'schedule_manage',true,'services_manage',true,'staff_manage',true,'customers_manage',true,'finance_view',true,'expenses_manage',true,'daily_closing_manage',true,'reviews_manage',true,'activity_view',true,'settings_manage',true,'gallery_manage',true)
    when 'manager' then jsonb_build_object('bookings_view',true,'bookings_manage',true,'payments_manage',true,'schedule_manage',true,'services_manage',true,'staff_manage',true,'customers_manage',true,'finance_view',false,'expenses_manage',true,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
    when 'reception' then jsonb_build_object('bookings_view',true,'bookings_manage',false,'payments_manage',true,'schedule_manage',true,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
    when 'cashier' then jsonb_build_object('bookings_view',true,'bookings_manage',false,'payments_manage',true,'schedule_manage',false,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
    else jsonb_build_object('bookings_view',false,'bookings_manage',false,'payments_manage',false,'schedule_manage',false,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',false,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
  end;
$$;

create or replace function public.get_my_salon_permissions(p_salon_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_role public.salon_role; v_defaults jsonb; v_overrides jsonb;
begin
  select role into v_role from public.salon_members where salon_id=p_salon_id and user_id=auth.uid() and is_active=true;
  if not found then raise exception 'Active salon membership required.' using errcode='42501'; end if;
  v_defaults:=public.salon_role_default_permissions(v_role);
  if v_role='owner'::public.salon_role then return v_defaults; end if;
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_overrides
    from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=auth.uid();
  return v_defaults || v_overrides;
end;
$$;
revoke all on function public.get_my_salon_permissions(uuid) from public, anon;
grant execute on function public.get_my_salon_permissions(uuid) to authenticated;

create or replace function public.set_salon_member_permission_overrides(p_salon_id uuid,p_user_id uuid,p_overrides jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_actor_name text; v_target_role public.salon_role; v_before jsonb; v_after jsonb;
begin
  if not public.has_salon_role(p_salon_id,array['owner'::public.salon_role]) then raise exception 'Only the salon owner can change permissions.' using errcode='42501'; end if;
  if jsonb_typeof(p_overrides)<>'object' then raise exception 'Invalid permission settings.'; end if;
  select role into v_target_role from public.salon_members where salon_id=p_salon_id and user_id=p_user_id;
  if not found then raise exception 'Team account not found.'; end if;
  if v_target_role='owner'::public.salon_role then raise exception 'Owner access is locked and cannot be changed.'; end if;
  if exists(select 1 from jsonb_each(p_overrides) e where e.key not in ('bookings_view','bookings_manage','payments_manage','schedule_manage','services_manage','staff_manage','customers_manage','finance_view','expenses_manage','daily_closing_manage','reviews_manage','activity_view','settings_manage','gallery_manage') or jsonb_typeof(e.value) not in ('boolean','null') or (e.key in ('reviews_manage','activity_view','settings_manage','gallery_manage') and e.value='true'::jsonb)) then raise exception 'Unknown permission or permission reserved for the salon owner.'; end if;
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_before from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  delete from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  insert into public.salon_member_permission_overrides(salon_id,user_id,permission_key,is_allowed)
  select p_salon_id,p_user_id,e.key,(e.value#>>'{}')::boolean from jsonb_each(p_overrides) e where jsonb_typeof(e.value)='boolean';
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_after from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  select full_name into v_actor_name from public.profiles where id=auth.uid();
  insert into public.activity_logs(salon_id,actor_user_id,actor_name,actor_role,action,entity_table,record_id,record_label,before_data,after_data)
  values(p_salon_id,auth.uid(),coalesce(v_actor_name,'Salon owner'),'owner','Updated user permissions','salon_members',p_user_id::text,
    (select coalesce(full_name,'Team member') from public.profiles where id=p_user_id),jsonb_build_object('permission_overrides',v_before),jsonb_build_object('permission_overrides',v_after));
end;
$$;
revoke all on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) from public, anon;
grant execute on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) to authenticated;
