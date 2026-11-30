-- 0002_functions.sql — helpers, views and RPCs

-- ---------------------------------------------------------------------------
-- Time helpers
-- ---------------------------------------------------------------------------
create or replace function public.today_wib()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Jakarta')::date
$$;

-- ---------------------------------------------------------------------------
-- Identity helpers (SECURITY DEFINER so RLS policies can call them without recursion)
-- ---------------------------------------------------------------------------
create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id from public.members m where m.auth_user_id = (select auth.uid())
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
      and m.position <> 'anggota'
      and m.is_active
  )
$$;

revoke execute on function public.current_member_id() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.current_member_id() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

-- recorded_by defaults to the member performing the insert
alter table public.dues_payments      alter column recorded_by set default public.current_member_id();
alter table public.savings_deposits   alter column recorded_by set default public.current_member_id();
alter table public.savings_withdrawals alter column recorded_by set default public.current_member_id();

-- ---------------------------------------------------------------------------
-- Period helpers
-- ---------------------------------------------------------------------------
create or replace function public.period_key_of(d date, t public.period_type_t)
returns text
language sql
immutable
set search_path = ''
as $$
  select case t
    when 'bulanan'  then to_char(d, 'YYYY-MM')
    when 'tahunan'  then to_char(d, 'YYYY')
    when 'sekali'   then 'once'
    when 'sukarela' then 'sukarela'
  end
$$;

-- ---------------------------------------------------------------------------
-- v_dues_bills: one row per (participant, billable period), computed on the fly.
--   * Starts at greatest(participant.start_date, category.start_date)
--   * Ends at least(today WIB, member.inactive_at) — the month/year of inactive_at is still billed
--   * Sukarela categories never produce bills
-- ---------------------------------------------------------------------------
create or replace view public.v_dues_bills
with (security_invoker = true)
as
with spans as (
  select
    p.category_id,
    p.member_id,
    c.name          as category_name,
    c.period_type,
    c.amount,
    greatest(p.start_date, c.start_date)                    as from_date,
    least(public.today_wib(), coalesce(m.inactive_at, 'infinity'::date)) as to_date
  from public.dues_participants p
  join public.dues_categories c on c.id = p.category_id
  join public.members m        on m.id = p.member_id
  where c.period_type <> 'sukarela'
),
periods as (
  -- bulanan
  select s.*, to_char(g, 'YYYY-MM') as period_key, g::date as period_start
  from spans s
  cross join lateral generate_series(
    date_trunc('month', s.from_date::timestamp), date_trunc('month', s.to_date::timestamp), interval '1 month') g
  where s.period_type = 'bulanan' and s.from_date <= s.to_date
  union all
  -- tahunan
  select s.*, to_char(g, 'YYYY'), g::date
  from spans s
  cross join lateral generate_series(
    date_trunc('year', s.from_date::timestamp), date_trunc('year', s.to_date::timestamp), interval '1 year') g
  where s.period_type = 'tahunan' and s.from_date <= s.to_date
  union all
  -- sekali
  select s.*, 'once', s.from_date
  from spans s
  where s.period_type = 'sekali' and s.from_date <= s.to_date
)
select
  pr.category_id,
  pr.category_name,
  pr.period_type,
  pr.member_id,
  pr.period_key,
  pr.period_start,
  pr.amount                                  as amount_billed,
  pay.id is not null                         as paid,
  pay.amount                                 as amount_paid,
  pay.paid_at,
  case when pay.id is null then pr.amount else 0 end as amount_due
from periods pr
left join public.dues_payments pay
  on  pay.category_id = pr.category_id
  and pay.member_id   = pr.member_id
  and pay.period_key  = pr.period_key;

-- ---------------------------------------------------------------------------
-- v_savings_balance: open (not yet withdrawn) deposits per member
-- ---------------------------------------------------------------------------
create or replace view public.v_savings_balance
with (security_invoker = true)
as
select
  d.member_id,
  sum(d.amount)::numeric(14, 0) as balance,
  count(*)                      as deposit_count,
  max(d.date)                   as last_deposit
from public.savings_deposits d
where d.withdrawal_id is null
group by d.member_id;

-- ---------------------------------------------------------------------------
-- RPC: record_dues_payment — one row per period (supports rapel / back-payment)
-- For sukarela categories pass period_keys = '{sukarela}' (or null) and the free amount.
-- ---------------------------------------------------------------------------
create or replace function public.record_dues_payment(
  p_member_id         uuid,
  p_category_id       uuid,
  p_period_keys       text[],
  p_paid_at           date,
  p_amount_per_period numeric,
  p_note              text default null
)
returns setof public.dues_payments
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cat public.dues_categories;
  v_key text;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mencatat pembayaran' using errcode = '42501';
  end if;

  select * into v_cat from public.dues_categories where id = p_category_id;
  if not found then
    raise exception 'Kategori iuran tidak ditemukan';
  end if;

  if p_amount_per_period is null or p_amount_per_period <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;

  if v_cat.period_type = 'sukarela' then
    return query
      insert into public.dues_payments (category_id, member_id, period_key, amount, paid_at, note)
      values (p_category_id, p_member_id, 'sukarela', p_amount_per_period, p_paid_at, p_note)
      returning *;
    return;
  end if;

  if p_period_keys is null or cardinality(p_period_keys) = 0 then
    raise exception 'Pilih minimal satu periode';
  end if;

  if not exists (
    select 1 from public.dues_participants
    where category_id = p_category_id and member_id = p_member_id
  ) then
    raise exception 'Anggota bukan peserta kategori ini';
  end if;

  foreach v_key in array p_period_keys loop
    if not exists (
      select 1 from public.v_dues_bills b
      where b.category_id = p_category_id and b.member_id = p_member_id and b.period_key = v_key
    ) then
      raise exception 'Periode % tidak memiliki tagihan', v_key;
    end if;
  end loop;

  return query
    insert into public.dues_payments (category_id, member_id, period_key, amount, paid_at, note)
    select p_category_id, p_member_id, k, p_amount_per_period, p_paid_at, p_note
    from unnest(p_period_keys) as k
    returning *;
exception
  when unique_violation then
    raise exception 'Salah satu periode sudah dibayar' using errcode = '23505';
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: withdraw_all_savings — cash out every open balance in one transaction
-- ---------------------------------------------------------------------------
create or replace function public.withdraw_all_savings(p_date date, p_note text default null)
returns public.savings_withdrawals
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_w public.savings_withdrawals;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mencairkan tabungan' using errcode = '42501';
  end if;

  if not exists (select 1 from public.savings_deposits where withdrawal_id is null) then
    raise exception 'Tidak ada saldo tabungan untuk dicairkan';
  end if;

  insert into public.savings_withdrawals (date, note)
  values (p_date, p_note)
  returning * into v_w;

  insert into public.savings_withdrawal_items (withdrawal_id, member_id, amount)
  select v_w.id, d.member_id, sum(d.amount)
  from public.savings_deposits d
  where d.withdrawal_id is null
  group by d.member_id
  having sum(d.amount) > 0;

  update public.savings_deposits
  set withdrawal_id = v_w.id
  where withdrawal_id is null;

  return v_w;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: attendance_recap — present / total per member within a date range.
-- Total counts meetings where the member has an attendance row (i.e. was on the list).
-- RLS on attendance limits non-admins to their own rows automatically.
-- ---------------------------------------------------------------------------
create or replace function public.attendance_recap(p_from date, p_to date)
returns table (
  member_id   uuid,
  full_name   text,
  is_active   boolean,
  present     bigint,
  total       bigint,
  percentage  numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.id,
    m.full_name,
    m.is_active,
    count(*) filter (where a.present),
    count(*),
    round(100.0 * count(*) filter (where a.present) / nullif(count(*), 0), 1)
  from public.attendance a
  join public.meetings mt on mt.id = a.meeting_id
  join public.members m   on m.id = a.member_id
  where mt.date between p_from and p_to
  group by m.id, m.full_name, m.is_active
  order by m.full_name
$$;

revoke execute on function public.record_dues_payment(uuid, uuid, text[], date, numeric, text) from public, anon;
revoke execute on function public.withdraw_all_savings(date, text) from public, anon;
revoke execute on function public.attendance_recap(date, date) from public, anon;
grant execute on function public.record_dues_payment(uuid, uuid, text[], date, numeric, text) to authenticated;
grant execute on function public.withdraw_all_savings(date, text) to authenticated;
grant execute on function public.attendance_recap(date, date) to authenticated;
