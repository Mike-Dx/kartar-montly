# Progress — Kartar Monthly

Tracks implementation against [implementation_plan.md](./implementation_plan.md).

Legend: ✅ done · 🟡 in progress / partially verified · ⏳ pending · ⚠️ blocked

## Decisions on open questions (defaults from the plan, change if needed)
1. Members see **only their own** attendance status/recap.
2. Payment amount is **pre-filled** from the category and **editable** by the admin.
3. Yearly dues are billed per **calendar year** (Jan–Dec) from the participant's start year.
4. A deactivated member is billed **up to and including** the month/year of `inactive_at`.
5. Plan stays at `docs/implementation_plan.md`; progress here.

## Deviations from the plan
- Linting uses **oxlint** (Vite's current default) instead of ESLint; Prettier added for formatting.
- Theme handling uses `next-themes` (class strategy + localStorage), which shadcn's `sonner` already depends on.
- Supabase CLI v3 generated `supabase/config.jsonc` (not `config.toml`).
- `settings` is also readable by `anon` so the login page can show the organization name.

---

## Phase 0 — Scaffolding ✅
- ✅ Vite 8 + React 19 + TypeScript scaffolded at repo root.
- ✅ Tailwind v4 (`@tailwindcss/vite`), shadcn/ui (radix base, nova preset) + common UI components in `src/components/ui/`.
- ✅ Installed: `react-router`, `@tanstack/react-query`, `@supabase/supabase-js`, `react-hook-form`, `zod`, `@hookform/resolvers`, `date-fns`, Tiptap, DOMPurify, `sonner`.
- ✅ Path alias `@/` (vite + tsconfig), Prettier config, Vitest.
- ✅ Helpers: `src/lib/format.ts` (`formatRupiah`, `formatTanggal`, `namaBulan`), `src/lib/period.ts` (`todayWIB`, `nowWIB`, `periodKey`, `periodLabel`, `monthKeysOfYear`), all WIB-based.
- ✅ `src/lib/supabase.ts` client, `.env.example`, `.env.local`, npm scripts (`db:*`, `gen:types`, `seed:admin`, `functions:serve`).
- ✅ `supabase init` + `supabase start` running locally via Docker; `enable_signup=false`, `site_url=http://localhost:5173`.

## Phase 1 — Database (migrations) ✅
- ✅ `supabase/migrations/0001_schema.sql`: enums (`position_t`, `gender_t`, `period_type_t`), all 13 tables, constraints, and indexes (including partial unique index on `dues_payments` excluding `'sukarela'`).
- ✅ `supabase/migrations/0002_functions.sql`: `today_wib()`, `current_member_id()`, `is_admin()`, `period_key_of()`, `v_dues_bills` (`security_invoker = true`), `v_savings_balance`, and RPCs `record_dues_payment`, `withdraw_all_savings`, `attendance_recap`.
- ✅ `supabase/migrations/0003_rls.sql`: RLS enabled on all 13 tables; admin full CRUD; anggota read-only on general info + own personal rows.
- ✅ `supabase/seed.sql` (default settings row) + `supabase/scripts/seed-admin.ts` (creates first Super Admin auth user + member row: `admin` / `admin123`).
- ✅ Types generated to `src/types/database.ts` via `supabase gen types typescript --local`.

## Phase 2 — Edge Function `admin-users` ✅
- ✅ `supabase/functions/admin-users/index.ts`: verifies caller JWT + `is_admin()` via caller-scoped client; uses service role key internally only.
- ✅ Actions implemented: `create` (with auth rollback on DB failure), `reset_password`, `deactivate` (bans user + sets `is_active=false`, `inactive_at`), `reactivate` (unbans), `update_username` (updates synthetic email).

## Phase 3 — Auth & App Shell ✅
- ✅ `src/features/auth/AuthProvider.tsx`: session + current member + `isAdmin`, blocks inactive members.
- ✅ `src/routes/guards.tsx`: `RequireAuth`, `RequireAdmin`, `RedirectIfAuth`.
- ✅ `src/features/auth/LoginPage.tsx`: username + password mapped to `username@kartar.local`, shows org name from `settings`.
- ✅ `src/features/auth/ChangePasswordPage.tsx`: self-service password update via `supabase.auth.updateUser`.
- ✅ `src/components/AppShell.tsx`: mobile-first layout (bottom nav + "Lainnya" sheet on mobile, sidebar on desktop), dark mode toggle (`next-themes` class strategy).
- ✅ `src/lib/query.ts`: TanStack Query defaults + global toast error handling (`sonner`).
- ✅ `src/routes/router.tsx` & `src/App.tsx`.

## Phase 4 — Anggota (Members) ✅
- ✅ `src/hooks/useMembers.ts` & `src/features/members/MembersPage.tsx` (admin-only).
- ✅ Search + active/inactive/all filter, responsive cards (mobile) & table (desktop).
- ✅ Zod-validated create/edit forms, reset password dialog, deactivate (with `inactive_at`) & reactivate via `admin-users` Edge Function.

## Phase 5 — Pertemuan & Daftar Hadir (Meetings & Attendance) ✅
- ✅ `src/hooks/useMeetings.ts`, `src/features/meetings/MeetingsPage.tsx`, `src/features/meetings/MeetingDetailPage.tsx`.
- ✅ Create/edit/delete meetings (date, location/host, agenda).
- ✅ Attendance tab: checklist of active members as of the meeting date (saved via upsert), guests added/removed by name; members see only their own status.
- ✅ Rekap Kehadiran tab: year filter + table with count & percentage via `attendance_recap` RPC.

## Phase 6 — Hasil Pertemuan (Meeting Results) ✅
- ✅ `src/components/RichTextEditor.tsx`: Tiptap rich text editor for admins + DOMPurify-sanitized `RichTextView` for read-only display.
- ✅ Catatan Penting: add, edit, delete, and reorder (`sort_order`) inside `MeetingDetailPage`.
- ✅ `src/hooks/useEvents.ts`, `src/features/events/EventFormDialog.tsx`, `src/features/events/EventsPage.tsx`: standalone CRUD page for Acara Penting + quick creation from a meeting with `meeting_id` pre-filled.

## Phase 7 — Iuran (Dues) ✅
- ✅ `src/hooks/useDues.ts` & `src/features/dues/DuesPage.tsx`.
- ✅ Categories CRUD (`bulanan`, `tahunan`, `sekali`, `sukarela`).
- ✅ Participants management: multi-select add (default `start_date = today WIB`), inline editable `start_date`, remove.
- ✅ Payments: member → category → multi-select unpaid periods (rapel) or free amount (`sukarela`), editable pre-filled amount, calls `record_dues_payment` RPC.
- ✅ Matrix: members × months (or years / once) with paid/unpaid/– cells and total tunggakan column.
- ✅ Member view: own outstanding bills + payment history.

## Phase 8 — Tabungan (Savings) ✅
- ✅ `src/hooks/useSavings.ts` & `src/features/savings/SavingsPage.tsx`.
- ✅ Deposits form + active balance list + deposit history (with delete for open deposits).
- ✅ "Cairkan Semua" confirmation dialog with per-member balance preview, calls `withdraw_all_savings` RPC; withdrawal history with per-member breakdown.
- ✅ Member view: own balance, deposit history, and withdrawal history.

## Phase 9 — Dashboard & Settings ✅
- ✅ `src/features/dashboard/DashboardPage.tsx`:
  - Admin: iuran masuk bulan ini, total tunggakan, total tabungan, acara mendatang, pertemuan terakhir.
  - Member: tunggakan pribadi, saldo tabungan pribadi, acara mendatang, pertemuan terakhir.
- ✅ `src/features/settings/SettingsPage.tsx`: organization name form reflected live in header/sidebar/login.

## Phase 10 — Verification ✅
- ✅ **SQL tests (pgTAP)**: `supabase/tests/database/01_rls_and_logic.test.sql` — `npx supabase test db` **18/18 passed** (RLS isolation & read-only enforcement for anggota, `v_dues_bills` mid-year join / deactivation / yearly / once / sukarela, `record_dues_payment` rapel & duplicate rejection, `withdraw_all_savings` balance reset).
- ✅ **Unit tests (Vitest)**: `src/lib/utils.test.ts` — `npm test` **6/6 passed**.
- ✅ **TypeScript & production build**: `npm run build` (`tsc -b && vite build`) **0 errors**.
- ✅ **Lint**: `npm run lint` (`oxlint`) **0 errors**.
- 🟡 **Manual UI walkthrough**: Ready to run locally (`npm run functions:serve` + `npm run dev`, login as `admin` / `admin123`).
