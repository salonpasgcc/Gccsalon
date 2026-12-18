-- Salonpas GCC: complete white-label salon settings.
-- Apply after 202612180003_authenticated_staff_permissions.sql.

alter table public.salons
  add column if not exists instagram_handle text,
  add column if not exists website_url text,
  add column if not exists logo_size text not null default 'medium'
    check (logo_size in ('small', 'medium', 'large')),
  add column if not exists custom_accent_enabled boolean not null default false,
  add column if not exists custom_accent_color text
    check (custom_accent_color is null or custom_accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists currency_display text not null default 'symbol'
    check (currency_display in ('symbol', 'auto_convert')),
  add column if not exists exchange_rates jsonb not null default '{}'::jsonb
    check (jsonb_typeof(exchange_rates) = 'object'),
  add column if not exists pay_at_salon_enabled boolean not null default true,
  add column if not exists card_enabled boolean not null default false,
  add column if not exists apple_pay_enabled boolean not null default false,
  add column if not exists tabby_enabled boolean not null default false,
  add column if not exists tamara_enabled boolean not null default false,
  add column if not exists bank_transfer_enabled boolean not null default false,
  add column if not exists booking_buffer_minutes integer not null default 0
    check (booking_buffer_minutes between 0 and 240),
  add column if not exists cancellation_notice_hours integer not null default 0
    check (cancellation_notice_hours between 0 and 720);

-- Keep updated_at consistent for salon profile and management records.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists salons_set_updated_at on public.salons;
create trigger salons_set_updated_at
before update on public.salons
for each row execute function public.set_updated_at();

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
before update on public.services
for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

-- Validate staff/service ownership at the database boundary.
create or replace function public.validate_staff_service_salon()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.staff st
    join public.services sv on sv.salon_id = st.salon_id
    where st.id = new.staff_id
      and sv.id = new.service_id
      and st.salon_id = new.salon_id
  ) then
    raise exception 'Staff member and service must belong to the same salon';
  end if;
  return new;
end;
$$;

drop trigger if exists staff_services_validate_salon on public.staff_services;
create trigger staff_services_validate_salon
before insert or update on public.staff_services
for each row execute function public.validate_staff_service_salon();

create or replace function public.validate_booking_service_salon()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.bookings b
    join public.services s on s.salon_id = b.salon_id
    where b.id = new.booking_id
      and s.id = new.service_id
  ) then
    raise exception 'Booking and service must belong to the same salon';
  end if;
  return new;
end;
$$;

drop trigger if exists booking_services_validate_salon on public.booking_services;
create trigger booking_services_validate_salon
before insert or update on public.booking_services
for each row execute function public.validate_booking_service_salon();
