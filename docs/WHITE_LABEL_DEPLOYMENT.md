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
3. Create the salon row and its owner membership using a trusted administrative setup process. Do not expose service-role credentials in the browser.
4. Deploy this repository to a dedicated Vercel project for the salon.
5. Set the three environment variables above and redeploy.
6. Connect the salon's custom domain in Vercel.
7. Invite the owner and staff through a trusted server-side onboarding flow.

## Commercial and free-tier note

Free plans are suitable for development and evaluation only where provider terms allow. Verify current commercial-use terms, quotas, backup/restore options, project limits, and inactivity policies before onboarding paying salons. Vercel Hobby is not intended for commercial client hosting; select a compliant plan for paid deployments.

## Current implementation status

- [x] Supabase browser client foundation.
- [x] Per-deployment salon slug resolver.
- [x] Initial schema for salons, memberships, staff, services, schedules, customers and bookings.
- [x] Initial RLS policies and server-side public booking RPC.
- [x] White-label settings columns, updated-at triggers and cross-salon relationship validation.
- [ ] Existing React screens and LocalStorage store migrated to Supabase.
- [ ] Owner/staff sign-in, invitation and onboarding flow.
- [ ] Customer booking UI connected to the booking RPC.
- [ ] Database migrations applied and tested in a disposable Supabase project.
- [ ] Payment gateway and notification integrations.

Do not treat the application as production-connected until the outstanding items are completed and the migrations/RLS are tested against a real Supabase project.
