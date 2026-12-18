-- Development seed data for the dedicated demo-salon deployment.
-- Safe to re-run: stable UUIDs and ON CONFLICT clauses keep this migration idempotent.
insert into public.salons (
  id, slug, name, tagline, accent_color, phone, whatsapp, email,
  address, city, country, currency, default_locale, timezone,
  vat_enabled, vat_percent, opening_time, closing_time, is_active
) values (
  '10000000-0000-4000-8000-000000000001',
  'demo-salon',
  'LUMIÈRE Atelier',
  'Where beauty is sculpted, not rushed.',
  '#D4AF37',
  '+971 50 000 0000',
  '+971 50 000 0000',
  'hello@example.com',
  'Demo address',
  'Dubai',
  'AE',
  'AED',
  'en',
  'Asia/Dubai',
  true,
  5,
  '09:00',
  '19:00',
  true
)
on conflict (slug) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  accent_color = excluded.accent_color,
  currency = excluded.currency,
  default_locale = excluded.default_locale,
  timezone = excluded.timezone,
  vat_enabled = excluded.vat_enabled,
  vat_percent = excluded.vat_percent,
  opening_time = excluded.opening_time,
  closing_time = excluded.closing_time;

insert into public.services (id, salon_id, name, description, category, duration_minutes, price, is_active, sort_order)
values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Signature Precision Cut','Tailored cut finished with a blow-dry ritual.','Hair Studio',60,95,true,1),
('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Lumière Balayage','Dimensional hand-painted color with a gloss finish.','Hair Studio',150,240,true,2),
('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Silk Press & Shine','Thermal smoothing treatment for mirror-like shine.','Hair Studio',75,130,true,3),
('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','Deep Tissue Massage','Targeted pressure therapy to release tension.','Spa & Massage',90,165,true,4),
('20000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','Hot Stone Ritual','Warm stone massage ritual.','Spa & Massage',80,175,true,5),
('20000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000001','Aroma Swedish Escape','Relaxing massage with essential-oil blends.','Spa & Massage',60,120,true,6),
('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000001','Gel Manicure Couture','Long-wear gel manicure.','Nails',45,65,true,7),
('20000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000001','Luxury Spa Pedicure','Soak, exfoliation, massage and polish.','Nails',60,85,true,8),
('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000001','Nail Art Atelier','Custom nail art and premium finishes.','Nails',30,55,true,9),
('20000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000001','24K Gold Radiance Facial','Gold-infused serum with lifting massage and mask.','Facial & Glow',75,195,true,10),
('20000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000001','Hydra Glow Resurfacing','Gentle resurfacing with hyaluronic infusion.','Facial & Glow',60,155,true,11),
('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000001','Bridal Glow Ensemble','Pre-event facial, peel and brow shaping.','Facial & Glow',120,320,true,12)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  duration_minutes = excluded.duration_minutes,
  price = excluded.price,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

insert into public.staff (id, salon_id, display_name, role_title, avatar_url, rating, is_active)
values
('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Isabelle Marchand','Master Colorist','https://images.pexels.com/photos/3993458/pexels-photo-3993458.jpeg?auto=compress&cs=tinysrgb&w=800',4.9,true),
('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Marcus Cole','Senior Hair Stylist','https://images.pexels.com/photos/5337979/pexels-photo-5337979.jpeg?auto=compress&cs=tinysrgb&w=800',4.8,true),
('30000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Amara Diallo','Spa Therapist','https://images.pexels.com/photos/37229295/pexels-photo-37229295.jpeg?auto=compress&cs=tinysrgb&w=800',5.0,true),
('30000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','Elena Vasquez','Nail Artist','https://images.pexels.com/photos/4677846/pexels-photo-4677846.jpeg?auto=compress&cs=tinysrgb&w=800',4.7,true),
('30000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','Yuki Tanaka','Aesthetician','https://images.pexels.com/photos/10600170/pexels-photo-10600170.jpeg?auto=compress&cs=tinysrgb&w=800',4.9,true)
on conflict (id) do update set
  display_name = excluded.display_name,
  role_title = excluded.role_title,
  avatar_url = excluded.avatar_url,
  rating = excluded.rating,
  is_active = excluded.is_active;

insert into public.staff_services (salon_id, staff_id, service_id)
select '10000000-0000-4000-8000-000000000001'::uuid, x.staff_id::uuid, x.service_id::uuid
from (values
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002'),
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000003'),
('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000005'),
('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000006'),
('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000007'),
('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000008'),
('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000009'),
('30000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000010'),
('30000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000011'),
('30000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000012'),
('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000010')
) as x(staff_id, service_id)
on conflict (staff_id, service_id) do nothing;

-- A full weekly schedule is seeded only for this development salon.
insert into public.staff_working_hours (salon_id, staff_id, weekday, start_time, end_time, is_day_off)
select '10000000-0000-4000-8000-000000000001'::uuid, s.id, d.weekday, '09:00', '19:00', false
from public.staff s
cross join generate_series(0,6) as d(weekday)
where s.salon_id = '10000000-0000-4000-8000-000000000001'
  and not exists (
    select 1 from public.staff_working_hours wh
    where wh.salon_id = s.salon_id and wh.staff_id = s.id and wh.weekday = d.weekday
  );
