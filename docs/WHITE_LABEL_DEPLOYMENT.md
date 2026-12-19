# Salonpas GCC — White-label deployment model

## Product model

Salonpas GCC is one reusable React application sold to independent salons. Each salon receives its own branded website, optional custom domain, Supabase project/database, owner and staff accounts, services, schedules, customers and bookings. This is a single-salon-per-deployment model, not a shared multi-tenant marketplace.

## Per-salon deployment variables

Configure these in that salon's Vercel project:

- `VITE_SUPABASE_URL`: the salon's Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: the salon project's public anon/publishable key.
- `VITE_SALON_SLUG`: the salon's unique slug in the `salons` table.

Only public browser keys may use the `VITE_` prefix. Never add a Supabase service-role key to frontend environment variables, Git, or client bundles.

## Initial setup

1. Create a Supabase project for the salon.
2. Apply SQL migrations in `supabase/migrations` in filename order.
3. Seed the salon catalogue and Arabic demo content where applicable. Create the salon row and claim the first owner using the authenticated owner bootstrap flow. Do not expose service-role credentials in the browser.
4. Deploy this repository to a dedicated Vercel project for the salon.
5. Set the three environment variables above and redeploy.
6. Connect the salon's custom domain in Vercel.
7. Invite the owner and staff through a trusted server-side onboarding flow.

## Commercial and free-tier note

Free plans are suitable for development and evaluation only where provider terms allow. Verify current commercial-use terms, quotas, backup/restore options, project limits, and inactivity policies before onboarding paying salons. Vercel Hobby is not intended for commercial client hosting; select a compliant plan for paid deployments.

## Current implementation status

- [x] Supabase browser client foundation and per-deployment salon slug resolver.
- [x] Initial schema, RLS policies, staff schedules and validated public booking RPC.
- [x] White-label settings columns and Arabic service/staff content fields.
- [x] Owner sign-in and first-owner claim flow.
- [x] Customer catalogue and staff assignments loaded from the salon's Supabase database.
- [x] Customer booking creation sent through the server-side booking RPC; server validates service, staff, hours, time off, price, VAT and overlaps.
- [x] Owner booking list loaded from membership-protected database records; status and manual payment updates persist through RLS.
- [x] Arabic storefront content and RTL language foundation.
- [ ] Apply and verify migrations 202612190007_demo_salon_arabic_content.sql, 202612190008_any_specialist_booking.sql and 202612190009_public_availability.sql in the development Supabase project.
- [x] Replace the local-only availability display with live database slot availability queries; final booking RPC revalidates availability.
- [x] Persist owner salon branding, logo uploads, business hours, contact details, currency, VAT and payment preferences to Supabase.
- [ ] Complete full staff schedule and service-assignment management.
- [ ] Complete customer booking lookup/secure appointment-pass retrieval across devices.
- [ ] Payment gateway, email/WhatsApp notifications and refund integrations.
- [ ] End-to-end testing of RLS, booking concurrency, Arabic RTL, responsive layouts and recovery/backup.

The public booking flow and owner booking dashboard now use the database path, but local preferences and parts of the management UI remain local/demo state. Do not treat this as production-ready until the pending migrations and end-to-end tests are complete.
