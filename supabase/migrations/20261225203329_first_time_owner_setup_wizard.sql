create or replace function public.get_salon_setup_status(p_salon_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salons s
    where s.id = p_salon_id and s.is_active = true
      and not exists (select 1 from public.salon_members m where m.salon_id = s.id)
  );
$$;

revoke all on function public.get_salon_setup_status(uuid) from public;
grant execute on function public.get_salon_setup_status(uuid) to anon, authenticated;

create or replace function public.claim_initial_salon_owner(
  p_salon_id uuid, p_full_name text, p_salon_name text, p_salon_name_ar text,
  p_phone text, p_country text, p_city text, p_timezone text, p_currency text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email_confirmed_at timestamptz;
begin
  if v_user_id is null then raise exception 'Sign in before setting up the salon owner account'; end if;
  select u.email_confirmed_at into v_email_confirmed_at from auth.users u where u.id = v_user_id;
  if v_email_confirmed_at is null then raise exception 'Verify your email address before completing salon setup'; end if;
  if nullif(trim(p_full_name), '') is null then raise exception 'Owner full name is required'; end if;
  if nullif(trim(p_salon_name), '') is null then raise exception 'Salon name is required'; end if;
  if p_currency is null or p_currency not in ('AED','SAR','QAR','KWD','BHD','OMR','USD') then raise exception 'Unsupported salon currency'; end if;
  if p_timezone is null or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_timezone) then raise exception 'Select a valid salon timezone'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_salon_id::text));
  if not exists (select 1 from public.salons s where s.id = p_salon_id and s.is_active = true) then raise exception 'Salon deployment was not found'; end if;
  if exists (select 1 from public.salon_members m where m.salon_id = p_salon_id) then raise exception 'This salon already has an owner or team account'; end if;
  update public.salons set name=trim(p_salon_name), name_ar=nullif(trim(p_salon_name_ar), ''),
    phone=nullif(trim(p_phone), ''), country=nullif(trim(p_country), ''),
    city=nullif(trim(p_city), ''), timezone=p_timezone, currency=p_currency,
    updated_at=pg_catalog.now() where id=p_salon_id;
  insert into public.profiles(id,full_name,phone) values(v_user_id,trim(p_full_name),nullif(trim(p_phone),''))
    on conflict(id) do update set full_name=excluded.full_name,phone=excluded.phone;
  insert into public.salon_members(salon_id,user_id,role,is_active) values(p_salon_id,v_user_id,'owner',true);
  return p_salon_id;
end;
$$;

revoke all on function public.claim_initial_salon_owner(uuid,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.claim_initial_salon_owner(uuid,text,text,text,text,text,text,text,text) to authenticated;
revoke all on function public.claim_salon_owner(text,text) from public, anon, authenticated;
