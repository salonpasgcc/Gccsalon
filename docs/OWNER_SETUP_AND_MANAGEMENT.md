# Owner setup and management data layer

Apply migrations in filename order, including:

- `202612190006_owner_bootstrap.sql`

The migration adds `claim_salon_owner(p_salon_slug, p_full_name)`. It requires an authenticated Supabase user and permits the first owner claim only while the salon has no rows in `salon_members`. The function serializes competing first-owner claims and creates the user's profile and owner membership in one transaction.

The browser data helpers in `src/lib/admin-data.ts` provide typed list/create/update/activate operations for salon services and staff. They rely on Supabase Auth and the existing row-level security policies; they do not use a service-role key.

## Important current status

These are backend foundations only. The existing dashboard still uses its local-storage store and has not yet been wired to these helpers. Do not treat Staff/Services editing as production-ready until the owner login flow and dashboard integration are completed and tested.
