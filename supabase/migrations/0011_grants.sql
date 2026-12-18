-- Fix: "permission denied for table ..." (42501). Newer Supabase projects do not automatically grant table access to the API roles,
-- so every table needs explicit GRANTs. Row Level Security still decides which rows each user can see or change.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- Tables that only the server (service role) may touch: no access for signed-in users even if a policy is added by mistake later.
revoke all on platform_admins, webhook_events, payment_methods, coupons, coupon_redemptions, entitlement_overrides from authenticated, anon;
-- Tables created by future migrations get the same grants automatically.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
