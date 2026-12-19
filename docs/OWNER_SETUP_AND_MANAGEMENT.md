# Owner setup and management data layer

Apply migrations in filename order, including:

- 202612190006_owner_bootstrap.sql
- 202612190007_demo_salon_arabic_content.sql
- 202612190008_any_specialist_booking.sql

The owner bootstrap function requires an authenticated Supabase user and permits the first owner claim only while the salon has no rows in salon_members. It serializes competing first-owner claims and creates the user's profile and owner membership in one transaction.

The browser data helpers in src/lib/admin-data.ts provide typed service/staff list, create, update and activation operations. They also load salon bookings through membership-protected RLS and persist booking status and manual payment-status updates. No service-role key is used in the browser.

The public storefront loads active services, staff and staff-service assignments from the dedicated salon database. Customer booking submission calls create_public_booking; database-side validation calculates price, duration and VAT and checks staff qualification, weekly hours, time off and overlapping bookings. The RPC can select an available specialist when the latest migration is installed.

## Remaining work

- Live availability lookup before the customer selects a time; the final booking RPC remains the authoritative validation.
- Persist salon branding/settings edits from the owner settings screen.
- Complete staff schedule and service-assignment management.
- Replace local-only booking pass history with a secure, cross-device customer lookup.
- Add verified payment gateway callbacks and notifications.

The dashboard still contains local/demo fallback data for some areas. Test the migrations, owner/staff RLS permissions, booking concurrency and full customer-to-owner workflow before treating the product as production-ready.
