-- 0003_rls.sql — Row Level Security
-- Admin (ketua/sekretaris/bendahara, active): full CRUD everywhere.
-- Anggota: read-only; general info + only their own rows on personal tables.

alter table public.members                  enable row level security;
alter table public.meetings                 enable row level security;
alter table public.attendance               enable row level security;
alter table public.meeting_guests           enable row level security;
alter table public.meeting_notes            enable row level security;
alter table public.events                   enable row level security;
alter table public.dues_categories          enable row level security;
alter table public.dues_participants        enable row level security;
alter table public.dues_payments            enable row level security;
alter table public.savings_deposits         enable row level security;
alter table public.savings_withdrawals      enable row level security;
alter table public.savings_withdrawal_items enable row level security;
alter table public.settings                 enable row level security;

-- Anonymous users get nothing except the org name (shown on the login page).
revoke all on all tables in schema public from anon;
grant select on public.settings to anon;

-- ---------------------------------------------------------------------------
-- Admin: full access on every table
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'members', 'meetings', 'attendance', 'meeting_guests', 'meeting_notes', 'events',
    'dues_categories', 'dues_participants', 'dues_payments',
    'savings_deposits', 'savings_withdrawals', 'savings_withdrawal_items', 'settings'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select public.is_admin())) with check ((select public.is_admin()))',
      'admin_all_' || t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Members (anggota): general info, read-only
-- ---------------------------------------------------------------------------
create policy member_read_meetings on public.meetings
  for select to authenticated using (true);
create policy member_read_meeting_notes on public.meeting_notes
  for select to authenticated using (true);
create policy member_read_meeting_guests on public.meeting_guests
  for select to authenticated using (true);
create policy member_read_events on public.events
  for select to authenticated using (true);
create policy member_read_dues_categories on public.dues_categories
  for select to authenticated using (true);
create policy anyone_read_settings on public.settings
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Members (anggota): own rows only, read-only
-- ---------------------------------------------------------------------------
create policy member_read_self on public.members
  for select to authenticated using (id = (select public.current_member_id()));

create policy member_read_own_attendance on public.attendance
  for select to authenticated using (member_id = (select public.current_member_id()));

create policy member_read_own_dues_participants on public.dues_participants
  for select to authenticated using (member_id = (select public.current_member_id()));

create policy member_read_own_dues_payments on public.dues_payments
  for select to authenticated using (member_id = (select public.current_member_id()));

create policy member_read_own_savings_deposits on public.savings_deposits
  for select to authenticated using (member_id = (select public.current_member_id()));

create policy member_read_own_withdrawal_items on public.savings_withdrawal_items
  for select to authenticated using (member_id = (select public.current_member_id()));

create policy member_read_own_withdrawals on public.savings_withdrawals
  for select to authenticated using (
    exists (
      select 1 from public.savings_withdrawal_items i
      where i.withdrawal_id = savings_withdrawals.id
        and i.member_id = (select public.current_member_id())
    )
  );

