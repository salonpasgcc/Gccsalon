-- Add a dedicated Reception login role. Permission parity is applied in the next migration.
ALTER TYPE public.salon_role ADD VALUE IF NOT EXISTS 'reception';
