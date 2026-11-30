-- 0004_super_admin.sql — Separate access role (super_admin/admin/anggota) from org position
-- Master data (members, settings, dues_categories): write restricted to super_admin; admin read-only.
-- Transactional data: full CRUD for admin & super_admin.
-- Only one active super_admin is allowed at a time; transferred atomically via transfer_super_admin().

create type public.role_t as enum ('super_admin', 'admin', 'anggota');

alter table public.members
  add column role public.role_t not null default 'anggota';

-- Backfill existing data: pengurus -> admin, earliest active ketua (or pengurus) -> super_admin
update public.members
set role = 'admin'
where position <> 'anggota';

update public.members
set role = 'super_admin'
where id = (
  select m.id
  from public.members m
  where m.is_active and m.position <> 'anggota'
  order by (m.position = 'ketua') desc, m.created_at asc, m.id asc
  limit 1
);

-- Enforce at most one active super_admin at the database level
create unique index members_single_active_super_admin
  on public.members (role)
  where role = 'super_admin' and is_active;

-- Prevent accidentally demoting or deactivating the active super_admin outside transfer_super_admin()
create or replace function public.guard_super_admin_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'super_admin'
     and old.is_active
     and (new.role <> 'super_admin' or not new.is_active)
     and current_setting('app.allow_super_admin_transfer', true) is distinct from 'on'
  then
    raise exception 'Super Admin tidak dapat diturunkan atau dinonaktifkan langsung. Serahkan hak Super Admin ke anggota aktif lain terlebih dahulu.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger trg_guard_super_admin_change
  before update on public.members
  for each row
  execute function public.guard_super_admin_change();

-- ---------------------------------------------------------------------------
-- Identity helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.auth_user_id = (select auth.uid())
      and m.role = 'super_admin'
      and m.is_active
  )
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.auth_user_id = (select auth.uid())
      and m.role in ('super_admin', 'admin')
      and m.is_active
  )
$$;

revoke execute on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RPC: transfer_super_admin — atomically transfer super_admin to another active member
-- ---------------------------------------------------------------------------
create or replace function public.transfer_super_admin(p_target_member_id uuid)
returns public.members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_target public.members;
begin
  if not public.is_super_admin() then
    raise exception 'Hanya Super Admin yang boleh menyerahkan hak Super Admin' using errcode = '42501';
  end if;

  v_caller_id := public.current_member_id();
  if p_target_member_id is null or p_target_member_id = v_caller_id then
    raise exception 'Pilih anggota aktif lain sebagai penerima Super Admin';
  end if;

  select * into v_target from public.members where id = p_target_member_id;
  if not found then
    raise exception 'Anggota tujuan tidak ditemukan';
  end if;
  if not v_target.is_active then
    raise exception 'Tidak dapat menyerahkan Super Admin ke anggota nonaktif';
  end if;

  perform set_config('app.allow_super_admin_transfer', 'on', true);

  update public.members
  set role = 'admin'
  where id = v_caller_id;

  update public.members
  set role = 'super_admin'
  where id = p_target_member_id
  returning * into v_target;

  return v_target;
end;
$$;

revoke execute on function public.transfer_super_admin(uuid) from public, anon;
grant execute on function public.transfer_super_admin(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Update RLS policies on master data tables: members, settings, dues_categories
-- ---------------------------------------------------------------------------
drop policy if exists admin_all_members on public.members;
drop policy if exists admin_all_settings on public.settings;
drop policy if exists admin_all_dues_categories on public.dues_categories;

create policy super_admin_all_members on public.members
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy admin_read_members on public.members
  for select to authenticated
  using ((select public.is_admin()));

create policy super_admin_all_settings on public.settings
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy super_admin_all_dues_categories on public.dues_categories
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

