-- Allow a signed-in customer to read only bookings associated with their verified Supabase Auth email.
-- Customers receive read-only access to their own booking rows and service snapshots.
create index if not exists bookings_customer_email_lower_idx
  on public.bookings (lower(customer_email))
  where customer_email is not null;

create policy "Customers can read their own verified-email bookings"
on public.bookings
for select
to authenticated
using (
  nullif((select auth.jwt() ->> 'email'), '') is not null
  and coalesce((select auth.jwt() ->> 'is_anonymous'), 'true') = 'false'
  and lower(customer_email) = lower((select auth.jwt() ->> 'email'))
);

create policy "Customers can read their own booking service lines"
on public.booking_services
for select
to authenticated
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_services.booking_id
      and nullif((select auth.jwt() ->> 'email'), '') is not null
      and coalesce((select auth.jwt() ->> 'is_anonymous'), 'true') = 'false'
      and lower(b.customer_email) = lower((select auth.jwt() ->> 'email'))
  )
);
