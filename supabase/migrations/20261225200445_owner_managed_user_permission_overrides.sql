create table if not exists public.salon_member_permission_overrides (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null,
  user_id uuid not null,
  permission_key text not null check (permission_key in (
    'bookings_view','bookings_manage','payments_manage','schedule_manage',
    'services_manage','staff_manage','customers_manage','finance_view',
    'expenses_manage','daily_closing_manage','reviews_manage',
    'activity_view','settings_manage','gallery_manage'
  )),
  is_allowed boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (salon_id,user_id,permission_key),
  foreign key (salon_id,user_id) references public.salon_members(salon_id,user_id) on delete cascade
);
create index if not exists salon_member_permission_overrides_user_idx on public.salon_member_permission_overrides(salon_id,user_id);
alter table public.salon_member_permission_overrides enable row level security;
revoke all on public.salon_member_permission_overrides from anon, authenticated;

create or replace function public.salon_role_default_permissions(p_role public.salon_role)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_role
    when 'owner' then jsonb_build_object('bookings_view',true,'bookings_manage',true,'payments_manage',true,'schedule_manage',true,'services_manage',true,'staff_manage',true,'customers_manage',true,'finance_view',true,'expenses_manage',true,'daily_closing_manage',true,'reviews_manage',true,'activity_view',true,'settings_manage',true,'gallery_manage',true)
    when 'manager' then jsonb_build_object('bookings_view',true,'bookings_manage',true,'payments_manage',true,'schedule_manage',true,'services_manage',true,'staff_manage',true,'customers_manage',true,'finance_view',false,'expenses_manage',true,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',true,'gallery_manage',false)
    when 'reception' then jsonb_build_object('bookings_view',true,'bookings_manage',false,'payments_manage',true,'schedule_manage',true,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
    when 'cashier' then jsonb_build_object('bookings_view',true,'bookings_manage',false,'payments_manage',true,'schedule_manage',false,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',true,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
    else jsonb_build_object('bookings_view',false,'bookings_manage',false,'payments_manage',false,'schedule_manage',false,'services_manage',false,'staff_manage',false,'customers_manage',false,'finance_view',false,'expenses_manage',false,'daily_closing_manage',false,'reviews_manage',false,'activity_view',false,'settings_manage',false,'gallery_manage',false)
  end;
$$;

create or replace function public.has_salon_permission(target_salon uuid, requested_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when m.role='owner'::public.salon_role then true
      when o.is_allowed is not null then o.is_allowed
      else coalesce((public.salon_role_default_permissions(m.role)->>requested_permission)::boolean,false) end
    from public.salon_members m
    left join public.salon_member_permission_overrides o on o.salon_id=m.salon_id and o.user_id=m.user_id and o.permission_key=requested_permission
    where m.salon_id=target_salon and m.user_id=auth.uid() and m.is_active=true limit 1
  ),false);
$$;
revoke all on function public.has_salon_permission(uuid,text) from public, anon;
grant execute on function public.has_salon_permission(uuid,text) to authenticated;

create or replace function public.get_salon_access_users(p_salon_id uuid)
returns table(user_id uuid,full_name text,email text,role text,is_active boolean,is_owner boolean,staff_id uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_salon_role(p_salon_id,array['owner'::public.salon_role]) then raise exception 'Only the salon owner can view user access.' using errcode='42501'; end if;
  return query
  select m.user_id,coalesce(nullif(p.full_name,''),nullif(st.display_name,''),'Team member'),u.email::text,m.role::text,m.is_active,(m.role='owner'::public.salon_role),st.id
  from public.salon_members m left join public.profiles p on p.id=m.user_id left join auth.users u on u.id=m.user_id
  left join public.staff st on st.profile_id=m.user_id and st.salon_id=m.salon_id
  where m.salon_id=p_salon_id order by (m.role='owner'::public.salon_role) desc,coalesce(p.full_name,st.display_name,'') asc;
end;
$$;
revoke all on function public.get_salon_access_users(uuid) from public, anon;
grant execute on function public.get_salon_access_users(uuid) to authenticated;

create or replace function public.set_salon_member_permission_overrides(p_salon_id uuid,p_user_id uuid,p_overrides jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_actor_name text; v_target_role public.salon_role; v_before jsonb; v_after jsonb;
begin
  if not public.has_salon_role(p_salon_id,array['owner'::public.salon_role]) then raise exception 'Only the salon owner can change permissions.' using errcode='42501'; end if;
  if jsonb_typeof(p_overrides)<>'object' then raise exception 'Invalid permission settings.'; end if;
  select role into v_target_role from public.salon_members where salon_id=p_salon_id and user_id=p_user_id and is_active is not null;
  if not found then raise exception 'Team account not found.'; end if;
  if v_target_role='owner'::public.salon_role then raise exception 'Owner access is locked and cannot be changed.'; end if;
  if exists(select 1 from jsonb_each(p_overrides) e where e.key not in ('bookings_view','bookings_manage','payments_manage','schedule_manage','services_manage','staff_manage','customers_manage','finance_view','expenses_manage','daily_closing_manage','reviews_manage','activity_view','settings_manage','gallery_manage') or jsonb_typeof(e.value) not in ('boolean','null')) then raise exception 'Unknown permission or invalid override value.'; end if;
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_before from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  delete from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  insert into public.salon_member_permission_overrides(salon_id,user_id,permission_key,is_allowed)
  select p_salon_id,p_user_id,e.key,(e.value#>>'{}')::boolean from jsonb_each(p_overrides) e where jsonb_typeof(e.value)='boolean';
  select coalesce(jsonb_object_agg(permission_key,is_allowed),'{}'::jsonb) into v_after from public.salon_member_permission_overrides where salon_id=p_salon_id and user_id=p_user_id;
  select full_name into v_actor_name from public.profiles where id=auth.uid();
  insert into public.activity_logs(salon_id,actor_user_id,actor_name,actor_role,action,entity_table,record_id,record_label,before_data,after_data)
  values(p_salon_id,auth.uid(),coalesce(v_actor_name,'Salon owner'),'owner','Updated user permissions','salon_members',p_user_id::text,
    (select coalesce(full_name,'Team member') from public.profiles where id=p_user_id),
    jsonb_build_object('permission_overrides',v_before),jsonb_build_object('permission_overrides',v_after));
end;
$$;
revoke all on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) from public, anon;
grant execute on function public.set_salon_member_permission_overrides(uuid,uuid,jsonb) to authenticated;

create or replace function public.prevent_owner_membership_mutation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='DELETE' and old.role='owner'::public.salon_role then raise exception 'The owner account cannot be deleted or deactivated here.'; end if;
  if tg_op='UPDATE' and old.role='owner'::public.salon_role then raise exception 'The owner account is locked and cannot be modified here.'; end if;
  if tg_op='UPDATE' and new.role='owner'::public.salon_role then raise exception 'Owner role cannot be assigned through team management.'; end if;
  return case when tg_op='DELETE' then old else new end;
end;
$$;
drop trigger if exists protect_owner_membership on public.salon_members;
create trigger protect_owner_membership before update or delete on public.salon_members for each row execute function public.prevent_owner_membership_mutation();

drop policy if exists "Cashiers and reception can read salon bookings" on public.bookings;
drop policy if exists "Owners and managers can create bookings" on public.bookings;
drop policy if exists "Owners and managers can read salon bookings" on public.bookings;
drop policy if exists "Owners and managers can update bookings" on public.bookings;
create policy "Team can read bookings with permission" on public.bookings for select to authenticated using (public.has_salon_permission(salon_id,'bookings_view'));
create policy "Team can create bookings with permission" on public.bookings for insert to authenticated with check (public.has_salon_permission(salon_id,'bookings_manage'));
create policy "Team can update bookings with permission" on public.bookings for update to authenticated using (public.has_salon_permission(salon_id,'bookings_manage')) with check (public.has_salon_permission(salon_id,'bookings_manage'));

drop policy if exists "Cashiers and reception can read booking service lines" on public.booking_services;
drop policy if exists "Owners and managers can manage booking service lines" on public.booking_services;
create policy "Team can read booking service lines with permission" on public.booking_services for select to authenticated using (exists(select 1 from public.bookings b where b.id=booking_services.booking_id and public.has_salon_permission(b.salon_id,'bookings_view')));
create policy "Team can manage booking service lines with permission" on public.booking_services for all to authenticated using (exists(select 1 from public.bookings b where b.id=booking_services.booking_id and public.has_salon_permission(b.salon_id,'bookings_manage'))) with check (exists(select 1 from public.bookings b where b.id=booking_services.booking_id and public.has_salon_permission(b.salon_id,'bookings_manage')));

drop policy if exists "Members can manage customers" on public.customers;
drop policy if exists "Owners and managers can read customers" on public.customers;
create policy "Team can manage customers with permission" on public.customers for all to authenticated using (public.has_salon_permission(salon_id,'customers_manage')) with check (public.has_salon_permission(salon_id,'customers_manage'));

drop policy if exists "Owners read daily closings" on public.daily_closings;
create policy "Team can read daily closings with permission" on public.daily_closings for select to authenticated using (public.has_salon_permission(salon_id,'daily_closing_manage'));

drop policy if exists "Owners and managers add expenses before closing" on public.salon_expenses;
drop policy if exists "Owners and managers delete expenses before closing" on public.salon_expenses;
drop policy if exists "Owners and managers edit expenses before closing" on public.salon_expenses;
drop policy if exists "Owners and managers read salon expenses" on public.salon_expenses;
create policy "Team can read expenses with permission" on public.salon_expenses for select to authenticated using (public.has_salon_permission(salon_id,'expenses_manage'));
create policy "Team can add expenses with permission before closing" on public.salon_expenses for insert to authenticated with check (public.has_salon_permission(salon_id,'expenses_manage') and created_by=auth.uid() and not exists(select 1 from public.daily_closings dc where dc.salon_id=salon_expenses.salon_id and dc.closing_date=salon_expenses.expense_date));
create policy "Team can edit expenses with permission before closing" on public.salon_expenses for update to authenticated using (public.has_salon_permission(salon_id,'expenses_manage') and not exists(select 1 from public.daily_closings dc where dc.salon_id=salon_expenses.salon_id and dc.closing_date=salon_expenses.expense_date)) with check (public.has_salon_permission(salon_id,'expenses_manage') and not exists(select 1 from public.daily_closings dc where dc.salon_id=salon_expenses.salon_id and dc.closing_date=salon_expenses.expense_date));
create policy "Team can delete expenses with permission before closing" on public.salon_expenses for delete to authenticated using (public.has_salon_permission(salon_id,'expenses_manage') and not exists(select 1 from public.daily_closings dc where dc.salon_id=salon_expenses.salon_id and dc.closing_date=salon_expenses.expense_date));

drop policy if exists "Managers can update salon profile" on public.salons;
create policy "Team can update salon profile with permission" on public.salons for update to authenticated using (public.has_salon_permission(id,'settings_manage')) with check (public.has_salon_permission(id,'settings_manage'));

drop policy if exists "Managers can manage services" on public.services;
create policy "Team can manage services with permission" on public.services for all to authenticated using (public.has_salon_permission(salon_id,'services_manage')) with check (public.has_salon_permission(salon_id,'services_manage'));

drop policy if exists "Managers can manage staff" on public.staff;
create policy "Team can manage staff with permission" on public.staff for all to authenticated using (public.has_salon_permission(salon_id,'staff_manage')) with check (public.has_salon_permission(salon_id,'staff_manage'));

drop policy if exists "Cashiers and reception can manage staff time off" on public.staff_time_off;
drop policy if exists "Managers can manage staff time off" on public.staff_time_off;
drop policy if exists "Owners and managers can read staff time off" on public.staff_time_off;
create policy "Team can manage staff time off with permission" on public.staff_time_off for all to authenticated using (public.has_salon_permission(salon_id,'schedule_manage')) with check (public.has_salon_permission(salon_id,'schedule_manage'));
create policy "Team can read staff time off with permission" on public.staff_time_off for select to authenticated using (public.has_salon_permission(salon_id,'schedule_manage'));

drop policy if exists "Cashiers and reception can manage weekly staff hours" on public.staff_working_hours;
drop policy if exists "Managers can manage weekly staff hours" on public.staff_working_hours;
create policy "Team can manage weekly staff hours with permission" on public.staff_working_hours for all to authenticated using (public.has_salon_permission(salon_id,'schedule_manage')) with check (public.has_salon_permission(salon_id,'schedule_manage'));

drop policy if exists "Owner cashier and reception save opening cash" on public.salon_opening_cash;
drop policy if exists "Salon team read opening cash" on public.salon_opening_cash;
create policy "Team can save opening cash with permission" on public.salon_opening_cash for insert to authenticated with check (opened_by=auth.uid() and public.has_salon_permission(salon_id,'daily_closing_manage') and not exists(select 1 from public.daily_closings dc where dc.salon_id=salon_opening_cash.salon_id and dc.closing_date=salon_opening_cash.opening_date));
create policy "Team can read opening cash with permission" on public.salon_opening_cash for select to authenticated using (public.has_salon_permission(salon_id,'daily_closing_manage'));
