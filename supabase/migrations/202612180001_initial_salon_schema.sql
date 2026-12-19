-- Salonpas GCC: single-salon-per-deployment foundation.
-- Apply this migration separately to each salon's Supabase project.
create extension if not exists pgcrypto;

create type public.salon_role as enum ('owner', 'manager', 'staff');
create type public.booking_status as enum ('pending', 'confirmed', 'in_service', 'completed', 'cancelled', 'no_show');
create type public.payment_status as enum ('unpaid', 'paid', 'refunded');
create type public.payment_method as enum ('pay_at_salon', 'card', 'apple_pay', 'tabby', 'tamara', 'bank_transfer');

create table public.salons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  name_ar text,
  tagline text,
  tagline_ar text,
  logo_url text,
  cover_url text,
  accent_color text not null default '#D4AF37' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  phone text,
  whatsapp text,
  email text,
  address text,
  city text,
  country text check (country is null or country in ('AE','SA','QA','KW','BH','OM')),
  currency text not null default 'AED' check (currency in ('AED','SAR','QAR','KWD','BHD','OMR','USD')),
  default_locale text not null default 'en' check (default_locale in ('en','ar')),
  timezone text not null default 'Asia/Dubai',
  vat_enabled boolean not null default false,
  vat_percent numeric(5,2) not null default 5 check (vat_percent between 0 and 100),
  opening_time time not null default '09:00',
  closing_time time not null default '19:00',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closing_time > opening_time)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table public.salon_members (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.salon_role not null default 'staff',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (salon_id, user_id)
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  display_name text not null,
  display_name_ar text,
  role_title text,
  role_title_ar text,
  bio text,
  avatar_url text,
  rating numeric(2,1) not null default 5 check (rating between 0 and 5),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (salon_id, profile_id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  name text not null,
  name_ar text,
  description text,
  description_ar text,
  category text not null,
  category_ar text,
  duration_minutes integer not null check (duration_minutes between 5 and 1440),
  price numeric(12,3) not null check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_services (
  salon_id uuid not null references public.salons(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  primary key (staff_id, service_id)
);

create table public.staff_working_hours (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_day_off boolean not null default false,
  check (end_time > start_time)
);

create table public.staff_time_off (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  unique (salon_id, phone)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  staff_id uuid not null references public.staff(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.booking_status not null default 'confirmed',
  payment_status public.payment_status not null default 'unpaid',
  payment_method public.payment_method not null default 'pay_at_salon',
  subtotal numeric(12,3) not null check (subtotal >= 0),
  tax_amount numeric(12,3) not null default 0 check (tax_amount >= 0),
  total numeric(12,3) not null check (total >= 0),
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  notes text,
  source text not null default 'online' check (source in ('online','walk_in','phone')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.booking_services (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id uuid not null references public.services(id),
  service_name text not null,
  duration_minutes integer not null,
  unit_price numeric(12,3) not null,
  primary key (booking_id, service_id)
);

create index bookings_salon_start_idx on public.bookings (salon_id, starts_at);
create index bookings_staff_start_idx on public.bookings (staff_id, starts_at);
create index services_salon_active_idx on public.services (salon_id, is_active, sort_order);
create index staff_salon_active_idx on public.staff (salon_id, is_active);

create or replace function public.is_salon_member(target_salon uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.salon_members m
    where m.salon_id = target_salon and m.user_id = auth.uid() and m.is_active = true
  );
$$;

create or replace function public.has_salon_role(target_salon uuid, allowed_roles public.salon_role[])
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.salon_members m
    where m.salon_id = target_salon and m.user_id = auth.uid()
      and m.is_active = true and m.role = any(allowed_roles)
  );
$$;

alter table public.salons enable row level security;
alter table public.profiles enable row level security;
alter table public.salon_members enable row level security;
alter table public.staff enable row level security;
alter table public.services enable row level security;
alter table public.staff_services enable row level security;
alter table public.staff_working_hours enable row level security;
alter table public.staff_time_off enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_services enable row level security;

-- Public storefront data only. Customer and booking records are never public.
create policy "Public can read active salon storefront" on public.salons
for select using (is_active = true);
create policy "Managers can update salon profile" on public.salons
for update using (public.has_salon_role(id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(id, array['owner','manager']::public.salon_role[]));

create policy "Users can read own profile" on public.profiles for select using (id = auth.uid());
create policy "Users can update own profile" on public.profiles for update
using (id = auth.uid()) with check (id = auth.uid());

create policy "Members can read own membership" on public.salon_members for select
using (public.is_salon_member(salon_id) and user_id = auth.uid());
create policy "Owners can manage membership" on public.salon_members for all
using (public.has_salon_role(salon_id, array['owner']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner']::public.salon_role[]));

create policy "Public can read active staff" on public.staff for select using (is_active = true);
create policy "Managers can manage staff" on public.staff for all
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Public can read active services" on public.services for select using (is_active = true);
create policy "Managers can manage services" on public.services for all
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Public can read staff service assignments" on public.staff_services for select using (true);
create policy "Managers can manage staff service assignments" on public.staff_services for all
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Public can read weekly staff hours" on public.staff_working_hours for select using (true);
create policy "Managers can manage weekly staff hours" on public.staff_working_hours for all
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Members can read staff time off" on public.staff_time_off for select
using (public.is_salon_member(salon_id));
create policy "Managers can manage staff time off" on public.staff_time_off for all
using (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager']::public.salon_role[]));

create policy "Members can read customers" on public.customers for select
using (public.is_salon_member(salon_id));
create policy "Members can manage customers" on public.customers for all
using (public.has_salon_role(salon_id, array['owner','manager','staff']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager','staff']::public.salon_role[]));

create policy "Members can read bookings" on public.bookings for select
using (public.is_salon_member(salon_id));
create policy "Members can create bookings" on public.bookings for insert
with check (public.has_salon_role(salon_id, array['owner','manager','staff']::public.salon_role[]));
create policy "Members can update bookings" on public.bookings for update
using (public.has_salon_role(salon_id, array['owner','manager','staff']::public.salon_role[]))
with check (public.has_salon_role(salon_id, array['owner','manager','staff']::public.salon_role[]));

create policy "Members can read booking service lines" on public.booking_services for select
using (exists (select 1 from public.bookings b where b.id = booking_id and public.is_salon_member(b.salon_id)));
create policy "Members can manage booking service lines" on public.booking_services for all
using (exists (select 1 from public.bookings b where b.id = booking_id and public.has_salon_role(b.salon_id, array['owner','manager','staff']::public.salon_role[])))
with check (exists (select 1 from public.bookings b where b.id = booking_id and public.has_salon_role(b.salon_id, array['owner','manager','staff']::public.salon_role[])));

-- Public appointment creation will be added only through a validated RPC.
revoke insert, update, delete on public.bookings from anon, authenticated;
revoke insert, update, delete on public.customers from anon, authenticated;
