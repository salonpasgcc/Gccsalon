# Salonpas GCC — White-label deployment model

## Product model

Salonpas GCC is one reusable React application sold to independent salons. Each salon receives its own branded website and optional custom domain, its own Supabase project and database, its own owner/staff accounts, services, schedules, customers and bookings, and its own Vercel deployment.

This is a single-salon-per-deployment model, not a shared multi-tenant marketplace. Salon identifiers and RLS policies provide defense in depth inside each salon database.

## Per-salon deployment variables

Configure these in that salon's Vercel project:

- VITE_SUPABASE_URL: the salon's Supabase project URL.
- VITE_SUPABASE_ANON_KEY: the salon project's public anon/publishable key.
- VITE_SALON_SLUG: the salon's unique slug in the salons table.

Only public browser keys may use the VITE_ prefix. Never add a Supabase service-role key to frontend environment variables, Git, or client bundles.

## Initial setup

1. Create a Supabase project for the salon.
2. Apply SQL migrations in supabase/migrations in filename order.
3. Create the salon row and its owner membership using a trusted administrative setup process.
4. Deploy this repository to a dedicated Vercel project for the salon.
5. Set the three environment variables above and redeploy.
6. Connect the salon's custom domain in Vercel.
7. Invite the owner and staff through a trusted server-side onboarding flow.

## Free-tier and commercial-use note

Free plans are suitable for development and evaluation only where provider terms allow. Verify current commercial-use terms, quotas, backup/restore options, project limits, and inactivity policies before onboarding paying salons. Vercel Hobby is not intended for commercial client hosting; select a compliant plan for paid deployments.

## Current implementation status

The first foundation milestone adds a Supabase browser client, a per-deployment salon slug resolver, a database schema for salon profile, membership, staff, services, assignments, schedules, time off, customers and bookings, and initial row-level security policies.

The existing UI still uses its demo/localStorage store. Do not treat the application as production-connected until the booking, settings and management stores are migrated to Supabase and the booking RPC is implemented and tested.
