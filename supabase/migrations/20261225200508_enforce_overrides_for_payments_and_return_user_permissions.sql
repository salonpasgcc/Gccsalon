drop function if exists public.get_salon_access_users(uuid);
create function public.get_salon_access_users(p_salon_id uuid)
returns table(user_id uuid,full_name text,email text,role text,is_active boolean,is_owner boolean,staff_id uuid,permission_overrides jsonb,default_permissions jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_salon_role(p_salon_id,array['owner'::public.salon_role]) then raise exception 'Only the salon owner can view user access.' using errcode='42501'; end if;
  return query
  select m.user_id,coalesce(nullif(p.full_name,''),nullif(st.display_name,''),'Team member'),u.email::text,m.role::text,m.is_active,
    (m.role='owner'::public.salon_role),st.id,
    coalesce((select jsonb_object_agg(o.permission_key,o.is_allowed) from public.salon_member_permission_overrides o where o.salon_id=m.salon_id and o.user_id=m.user_id),'{}'::jsonb),
    public.salon_role_default_permissions(m.role)
  from public.salon_members m left join public.profiles p on p.id=m.user_id left join auth.users u on u.id=m.user_id
  left join public.staff st on st.profile_id=m.user_id and st.salon_id=m.salon_id
  where m.salon_id=p_salon_id order by (m.role='owner'::public.salon_role) desc,coalesce(p.full_name,st.display_name,'') asc;
end;
$$;
revoke all on function public.get_salon_access_users(uuid) from public, anon;
grant execute on function public.get_salon_access_users(uuid) to authenticated;

create or replace function public.record_booking_payment(p_salon_id uuid,p_booking_id uuid,p_paid boolean,p_method text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_method public.payment_method;
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if not public.has_salon_permission(p_salon_id,'payments_manage') then raise exception 'You do not have permission to record payments.' using errcode='42501'; end if;
  if not p_paid and not public.has_salon_role(p_salon_id,array['owner'::public.salon_role,'manager'::public.salon_role]) then raise exception 'Only an owner or manager can reverse a recorded payment.' using errcode='42501'; end if;
  if p_paid then
    if p_method not in ('cash','visa','mastercard','card') then raise exception 'Choose a valid payment method.'; end if;
    v_method:=p_method::public.payment_method;
  else v_method:='pay_at_salon'::public.payment_method; end if;
  update public.bookings set payment_status=(case when p_paid then 'paid' else 'unpaid' end)::public.payment_status,
    payment_method=v_method,paid_at=case when p_paid then now() else null end where id=p_booking_id and salon_id=p_salon_id;
  if not found then raise exception 'Booking not found for this salon.'; end if;
end;
$$;
revoke all on function public.record_booking_payment(uuid,uuid,boolean,text) from public, anon;
grant execute on function public.record_booking_payment(uuid,uuid,boolean,text) to authenticated;
