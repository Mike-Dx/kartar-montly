-- 0005_grants.sql — Explicit schema, table, view, sequence, and function grants
-- Ensures Data API roles (`anon`, `authenticated`, `service_role`) have the
-- required Postgres privileges even on Supabase Cloud projects where default
-- auto-grants for new tables are disabled. Row-level access is still enforced
-- by RLS policies defined in 0003_rls.sql and 0004_super_admin.sql.

grant usage on schema public to anon, authenticated, service_role;

-- Anon: only org settings (shown on the login page)
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select on public.settings to anon;

-- Authenticated: table, view, and sequence privileges (RLS enforces row access)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Service role: full access (used by seed-admin and admin-users Edge Function)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Helper functions used by security_invoker views
grant execute on function public.today_wib() to authenticated;
grant execute on function public.period_key_of(date, public.period_type_t) to authenticated;
