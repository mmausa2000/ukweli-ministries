-- Run once on existing databases before deploying the shipping fields.
-- Existing rows remain NULL (digital-only); row-level security is unchanged.
alter table public.baptism_certificates
  add column if not exists shipping_address jsonb
  check (shipping_address is null or jsonb_typeof(shipping_address) = 'object');
