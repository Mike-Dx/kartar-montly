-- Runs after migrations on `supabase db reset`.
insert into public.settings (id, org_name)
values (1, 'Karang Taruna')
on conflict (id) do nothing;

-- The first admin (Ketua) is created by `npm run seed:admin`
-- (supabase/scripts/seed-admin.ts) because it needs the Auth Admin API.

