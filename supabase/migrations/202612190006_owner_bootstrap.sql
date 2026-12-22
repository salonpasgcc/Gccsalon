-- Secure first-owner bootstrap for a dedicated single-salon deployment.
-- The first authenticated account may claim ownership only while the salon has no members.
create or replace function public.claim_salon_owner(p_salon_slug text, p_full_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_salon_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in before setting up the salon owner account';
  end if;

  if nullif(trim(p_full_name), '') is null then
    raise exception 'Full name is required';
  end if;

  select id into v_salon_id
  from public.salons
  where slug = p_salon_slug and is_active = true;

  if v_salon_id is null then
    raise exception 'Salon deployment was not found';
  end if;

  -- Serialize first-owner claims for this salon.
  perform pg_advisory_xact_lock(hashtext(v_salon_id::text));

  if exists (select 1 from public.salon_members where salon_id = v_salon_id) then
    raise exception 'This salon already has an owner account';
  end if;

  insert into public.profiles (id, full_name)
  values (v_user_id, trim(p_full_name))
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.salon_members (salon_id, user_id, role, is_active)
  values (v_salon_id, v_user_id, 'owner', true);

  return v_salon_id;
end;
$$;

revoke all on function public.claim_salon_owner(text, text) from public;
grant execute on function public.claim_salon_owner(text, text) to authenticated;
