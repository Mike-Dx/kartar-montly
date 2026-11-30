begin;

select plan(29);

-- Helper to switch to a simulated authenticated user
create or replace function pg_temp.act_as(p_user_id uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
end;
$$;

-- Seed 4 auth users: super_admin (ketua), admin (bendahara), anggota A, anggota B (deactivated)
insert into auth.users (id, email, aud, role) values
  ('11111111-1111-1111-1111-111111111111', 'test_ketua@kartar.local', 'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'test_bendahara@kartar.local', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'test_andi@kartar.local', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'test_budi@kartar.local', 'authenticated', 'authenticated');

-- Clear any pre-existing super_admin in this test transaction so our fixture super_admin is unique
select set_config('app.allow_super_admin_transfer', 'on', true);
update public.members set role = 'admin' where role = 'super_admin' and id not in ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select set_config('app.allow_super_admin_transfer', 'off', true);

insert into public.members (id, auth_user_id, username, full_name, position, role, is_active, inactive_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'test_ketua', 'Ketua Test', 'ketua', 'super_admin', true, null),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '44444444-4444-4444-4444-444444444444', 'test_bendahara', 'Bendahara Test', 'bendahara', 'admin', true, null),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'test_andi', 'Andi Test', 'anggota', 'anggota', true, null),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'test_budi', 'Budi Nonaktif', 'anggota', 'anggota', false, date '2026-03-10');

-- Act as super_admin to set up master data & fixtures
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');

select is(public.is_super_admin(), true, 'super_admin aktif adalah super_admin');
select is(public.is_admin(), true, 'super_admin aktif juga merupakan admin');

-- Create meeting + attendance for Andi (present) & Budi (absent)
insert into public.meetings (id, date, location, agenda) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', date '2026-02-15', 'Balai RT', 'Rapat Bulanan');
insert into public.attendance (meeting_id, member_id, present) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc', false);

-- Create dues categories: bulanan, tahunan, sekali, sukarela
insert into public.dues_categories (id, name, period_type, amount, start_date) values
  ('10000000-0000-0000-0000-000000000001', 'Kas Bulanan', 'bulanan', 25000, date '2026-01-01'),
  ('10000000-0000-0000-0000-000000000002', 'Iuran Tahunan', 'tahunan', 100000, date '2025-01-01'),
  ('10000000-0000-0000-0000-000000000003', 'Seragam', 'sekali', 150000, date '2026-01-01'),
  ('10000000-0000-0000-0000-000000000004', 'Infaq', 'sukarela', null, date '2026-01-01');

-- Andi joins Kas Bulanan mid-year (2026-09-15); Budi joined 2026-01-01 and deactivated 2026-03-10
insert into public.dues_participants (category_id, member_id, start_date) values
  ('10000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', date '2026-09-15'),
  ('10000000-0000-0000-0000-000000000001', 'cccccccc-cccc-cccc-cccc-cccccccccccc', date '2026-01-01'),
  ('10000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', date '2025-06-01'),
  ('10000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', date '2026-01-01'),
  ('10000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', date '2026-01-01');

-- 1. Deactivated member Budi billed only Jan, Feb, Mar 2026 (3 months)
select is(
  (select count(*)::int from public.v_dues_bills
   where category_id = '10000000-0000-0000-0000-000000000001'
     and member_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  3,
  'anggota nonaktif (2026-03-10) hanya ditagih Jan–Mar 2026 (3 bulan)'
);

-- 2. Andi joined 2026-09-15 -> no bills before 2026-09
select is(
  (select min(period_key) from public.v_dues_bills
   where category_id = '10000000-0000-0000-0000-000000000001'
     and member_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  '2026-09',
  'peserta baru tidak ditagih mundur sebelum start_date'
);

-- 3. Yearly category produces 2025 & 2026 for Andi
select ok(
  exists (
    select 1 from public.v_dues_bills
    where category_id = '10000000-0000-0000-0000-000000000002'
      and member_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
      and period_key = '2025'
  ),
  'kategori tahunan menghasilkan periode 2025'
);

-- 4. One-time category produces single 'once' bill
select is(
  (select count(*)::int from public.v_dues_bills
   where category_id = '10000000-0000-0000-0000-000000000003'
     and member_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
     and period_key = 'once'),
  1,
  'kategori sekali menghasilkan 1 tagihan period_key = once'
);

-- 5. Sukarela category never produces bills
select is(
  (select count(*)::int from public.v_dues_bills
   where category_id = '10000000-0000-0000-0000-000000000004'),
  0,
  'kategori sukarela tidak menghasilkan tagihan di v_dues_bills'
);

-- 6. Rapel payment RPC records multiple periods in one transaction
select is(
  (select count(*)::int from public.record_dues_payment(
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '10000000-0000-0000-0000-000000000001',
    array['2026-01', '2026-02'],
    date '2026-02-20',
    25000,
    'Rapel 2 bulan'
  )),
  2,
  'record_dues_payment rapel menyimpan 2 baris pembayaran'
);

-- 7. After rapel, Budi only has 1 unpaid period left (2026-03)
select is(
  (select sum(amount_due)::int from public.v_dues_bills
   where category_id = '10000000-0000-0000-0000-000000000001'
     and member_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  25000,
  'tunggakan Budi tersisa Rp 25.000 (2026-03)'
);

-- 8. Duplicate period payment is rejected
select throws_ok(
  $$select * from public.record_dues_payment(
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '10000000-0000-0000-0000-000000000001',
    array['2026-01'],
    date '2026-02-21',
    25000
  )$$,
  '23505',
  null,
  'pembayaran periode yang sudah lunas ditolak'
);

-- 9. Savings deposits + withdraw_all_savings RPC
insert into public.savings_deposits (member_id, amount, date, note) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 50000, date '2026-02-01', 'Setor 1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 30000, date '2026-02-15', 'Setor 2'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 40000, date '2026-02-10', 'Setor Budi');

select is(
  (select balance::int from public.v_savings_balance where member_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  80000,
  'saldo tabungan Andi = Rp 80.000'
);

select ok(
  (select id is not null from public.withdraw_all_savings(date '2026-03-01', 'Cair Lebaran')),
  'withdraw_all_savings berhasil membuat pencairan'
);

select is(
  (select count(*)::int from public.v_savings_balance),
  0,
  'setelah pencairan massal semua saldo aktif menjadi 0'
);

select is(
  (select sum(amount)::int from public.savings_withdrawal_items),
  120000,
  'item pencairan mencatat total Rp 120.000'
);

-- Add a new open deposit for Budi so we can test RLS isolation as Andi
insert into public.savings_deposits (member_id, amount, date) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 20000, date '2026-04-01');

-- ---------------------------------------------------------------------------
-- Switch to Anggota (Andi) and verify RLS
-- ---------------------------------------------------------------------------
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');

select is(public.is_admin(), false, 'anggota biasa bukan admin');

-- 13. Andi sees only his own member row
select is(
  (select count(*)::int from public.members),
  1,
  'RLS members: anggota hanya melihat datanya sendiri'
);

-- 14. Andi sees only his own attendance row
select is(
  (select count(*)::int from public.attendance where meeting_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  1,
  'RLS attendance: anggota hanya melihat kehadirannya sendiri'
);

-- 15. Andi cannot see Budi's open savings balance
select is(
  (select count(*)::int from public.v_savings_balance),
  0,
  'RLS v_savings_balance: anggota tidak melihat saldo anggota lain'
);

-- 16. Anggota cannot write to meetings
select throws_ok(
  $$insert into public.meetings (date, location) values (date '2026-05-01', 'Illegal')$$,
  '42501',
  null,
  'RLS write: anggota tidak boleh membuat pertemuan'
);

-- ---------------------------------------------------------------------------
-- Switch to Admin (Bendahara): can edit transactions, read-only on master data
-- ---------------------------------------------------------------------------
select pg_temp.act_as('44444444-4444-4444-4444-444444444444');

select is(public.is_admin(), true, 'bendahara ber-role admin adalah admin');
select is(public.is_super_admin(), false, 'admin biasa bukan super_admin');

-- Admin can read all members (at least our 4 fixtures)
select ok(
  (select count(*) from public.members) >= 4,
  'RLS members: admin dapat membaca semua daftar anggota'
);

-- Admin can insert transactional data (meetings)
select lives_ok(
  $$insert into public.meetings (date, location, agenda) values (date '2026-05-10', 'Pos Ronda', 'Rapat Admin')$$,
  'RLS transactions: admin boleh membuat pertemuan'
);

-- Admin cannot insert master data: dues_categories
select throws_ok(
  $$insert into public.dues_categories (name, period_type, amount, start_date) values ('Illegal Cat', 'bulanan', 10000, date '2026-01-01')$$,
  '42501',
  null,
  'RLS master data: admin tidak boleh menambah kategori iuran'
);

-- Admin cannot insert master data: members
select throws_ok(
  $$insert into public.members (username, full_name, position, role) values ('illegal_user', 'Illegal', 'anggota', 'anggota')$$,
  '42501',
  null,
  'RLS master data: admin tidak boleh menambah anggota'
);

-- Admin cannot call transfer_super_admin
select throws_ok(
  $$select * from public.transfer_super_admin('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501',
  null,
  'RPC transfer_super_admin: admin biasa ditolak'
);

-- ---------------------------------------------------------------------------
-- Switch back to Super Admin: guard trigger & atomic transfer
-- ---------------------------------------------------------------------------
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');

-- Super Admin cannot demote self directly
select throws_ok(
  $$update public.members set role = 'admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'P0001',
  null,
  'trigger: super_admin tidak boleh diturunkan langsung tanpa transfer'
);

-- Transfer Super Admin to Bendahara atomically
select is(
  (select role::text from public.transfer_super_admin('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')),
  'super_admin',
  'transfer_super_admin menaikkan target menjadi super_admin'
);

-- Old Super Admin is now regular admin
select is(
  public.is_super_admin(),
  false,
  'setelah transfer, super_admin lama otomatis turun menjadi admin'
);

select * from finish();
rollback;

