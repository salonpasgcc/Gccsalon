create table if not exists public.salon_gallery (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  storage_path text not null,
  image_url text not null,
  category text not null default 'interior' check (category in ('interior','work','team','ambience')),
  title text,
  title_ar text,
  caption text,
  caption_ar text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint salon_gallery_storage_path_unique unique (storage_path)
);

create index if not exists salon_gallery_public_order_idx
  on public.salon_gallery (salon_id, is_active, sort_order, created_at desc);

alter table public.salon_gallery enable row level security;

drop policy if exists "Public can view active salon gallery" on public.salon_gallery;
create policy "Public can view active salon gallery"
  on public.salon_gallery for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Owners can manage salon gallery" on public.salon_gallery;
create policy "Owners can manage salon gallery"
  on public.salon_gallery for all
  to authenticated
  using (public.has_salon_role(salon_id, array['owner'::public.salon_role]))
  with check (public.has_salon_role(salon_id, array['owner'::public.salon_role]));

grant select on public.salon_gallery to anon, authenticated;
grant insert, update, delete on public.salon_gallery to authenticated;
