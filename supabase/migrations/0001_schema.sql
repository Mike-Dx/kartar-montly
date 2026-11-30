-- 0001_schema.sql — Kartar Monthly core schema
-- All "date" columns are calendar dates in Asia/Jakarta (WIB).

create type public.position_t as enum ('ketua', 'sekretaris', 'bendahara', 'anggota');
create type public.gender_t as enum ('L', 'P');
create type public.period_type_t as enum ('bulanan', 'tahunan', 'sekali', 'sukarela');

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
create table public.members (
  id            uuid primary key default gen_random_uuid(),
  auth_user_id  uuid unique references auth.users (id) on delete set null,
  username      text not null unique
                check (username ~ '^[a-z0-9._-]{3,32}$'),
  full_name     text not null check (length(trim(full_name)) > 0),
  phone         text,
  gender        public.gender_t,
  position      public.position_t not null default 'anggota',
  is_active     boolean not null default true,
  inactive_at   date,
  created_at    timestamptz not null default now(),
  constraint members_inactive_consistency
    check ((is_active and inactive_at is null) or (not is_active and inactive_at is not null))
);

-- ---------------------------------------------------------------------------
-- Meetings, attendance, guests, notes
-- ---------------------------------------------------------------------------
create table public.meetings (
  id            uuid primary key default gen_random_uuid(),
  date          date not null,
  location      text,
  agenda        text,
  minutes_html  text,
  created_at    timestamptz not null default now()
);
create index meetings_date_idx on public.meetings (date desc);

create table public.attendance (
  meeting_id  uuid not null references public.meetings (id) on delete cascade,
  member_id   uuid not null references public.members (id) on delete cascade,
  present     boolean not null default false,
  primary key (meeting_id, member_id)
);
create index attendance_member_idx on public.attendance (member_id);

create table public.meeting_guests (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid not null references public.meetings (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0)
);
create index meeting_guests_meeting_idx on public.meeting_guests (meeting_id);

create table public.meeting_notes (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid not null references public.meetings (id) on delete cascade,
  content     text not null check (length(trim(content)) > 0),
  sort_order  integer not null default 0
);
create index meeting_notes_meeting_idx on public.meeting_notes (meeting_id, sort_order);

-- ---------------------------------------------------------------------------
-- Events (Acara Penting)
-- ---------------------------------------------------------------------------
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(trim(title)) > 0),
  date         date not null,
  location     text,
  description  text,
  meeting_id   uuid references public.meetings (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index events_date_idx on public.events (date);

-- ---------------------------------------------------------------------------
-- Dues (Iuran)
-- ---------------------------------------------------------------------------
create table public.dues_categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) > 0),
  period_type  public.period_type_t not null,
  amount       numeric(14, 0) check (amount is null or amount > 0),
  start_date   date not null,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint dues_categories_amount_by_type
    check ((period_type = 'sukarela') = (amount is null))
);

create table public.dues_participants (
  category_id  uuid not null references public.dues_categories (id) on delete cascade,
  member_id    uuid not null references public.members (id) on delete cascade,
  start_date   date not null,
  primary key (category_id, member_id)
);
create index dues_participants_member_idx on public.dues_participants (member_id);

create table public.dues_payments (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.dues_categories (id) on delete restrict,
  member_id    uuid not null references public.members (id) on delete restrict,
  -- 'YYYY-MM' (bulanan) | 'YYYY' (tahunan) | 'once' (sekali) | 'sukarela'
  period_key   text not null
               check (period_key ~ '^(\d{4}-(0[1-9]|1[0-2])|\d{4}|once|sukarela)$'),
  amount       numeric(14, 0) not null check (amount > 0),
  paid_at      date not null,
  note         text,
  recorded_by  uuid references public.members (id) on delete set null,
  created_at   timestamptz not null default now()
);
create unique index dues_payments_unique_period
  on public.dues_payments (category_id, member_id, period_key)
  where period_key <> 'sukarela';
create index dues_payments_member_idx on public.dues_payments (member_id);
create index dues_payments_paid_at_idx on public.dues_payments (paid_at);

-- ---------------------------------------------------------------------------
-- Savings (Tabungan)
-- ---------------------------------------------------------------------------
create table public.savings_withdrawals (
  id           uuid primary key default gen_random_uuid(),
  date         date not null,
  note         text,
  recorded_by  uuid references public.members (id) on delete set null,
  created_at   timestamptz not null default now()
);

create table public.savings_withdrawal_items (
  withdrawal_id  uuid not null references public.savings_withdrawals (id) on delete cascade,
  member_id      uuid not null references public.members (id) on delete restrict,
  amount         numeric(14, 0) not null check (amount > 0),
  primary key (withdrawal_id, member_id)
);
create index savings_withdrawal_items_member_idx on public.savings_withdrawal_items (member_id);

create table public.savings_deposits (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid not null references public.members (id) on delete restrict,
  amount         numeric(14, 0) not null check (amount > 0),
  date           date not null,
  note           text,
  recorded_by    uuid references public.members (id) on delete set null,
  withdrawal_id  uuid references public.savings_withdrawals (id) on delete restrict,
  created_at     timestamptz not null default now()
);
create index savings_deposits_member_open_idx
  on public.savings_deposits (member_id) where withdrawal_id is null;

-- ---------------------------------------------------------------------------
-- Settings (single row)
-- ---------------------------------------------------------------------------
create table public.settings (
  id        smallint primary key default 1 check (id = 1),
  org_name  text not null default 'Karang Taruna'
);

