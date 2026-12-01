# AGENTS.md

Guidance for AI coding agents working in **Kartar Monthly** — a single-tenant monthly meeting, attendance, dues (*iuran*), personal savings (*tabungan*), and events (*acara*) management app built with React + Supabase.

## Tech Stack
- **Frontend**: React 19, TypeScript (~7.0), Vite 8, React Router 8, TanStack Query v5
- **UI & Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), shadcn/ui (`radix-nova`, Lucide icons), `next-themes` (dark mode via `class`), `sonner`
- **Forms & Content**: `react-hook-form`, `zod` v4, `@hookform/resolvers`, Tiptap + DOMPurify, `date-fns` v4 (`id` locale)
- **Backend**: Local Supabase (CLI v3 + Docker) — Postgres migrations, RLS, SQL views/RPCs, Deno Edge Function (`admin-users`)
- **Tooling**: Oxlint, Prettier (`prettier-plugin-tailwindcss`), Vitest, pgTAP (`supabase test db`)

## Repository Structure
- `src/features/<domain>/` — Page modules (`auth`, `dashboard`, `members`, `meetings`, `events`, `dues`, `savings`, `settings`)
- `src/hooks/` — TanStack Query hooks & query-key factories (`*Keys`) per domain
- `src/components/` — Shared layout/UI (`AppShell`, `PageHeader`, `EmptyState`, `RichTextEditor`); `ui/` holds shadcn/ui primitives
- `src/routes/` — `router.tsx` (Indonesian routes: `/pertemuan`, `/acara`, `/iuran`, `/tabungan`, `/anggota`, `/pengaturan`, `/ganti-password`) & `guards.tsx` (`RequireAuth`, `RequireAdmin`, `RedirectIfAuth`)
- `src/lib/` — `supabase.ts`, `query.ts`, `unwrap.ts`, `format.ts`, `period.ts`, `utils.ts`
- `src/types/` — `database.ts` (auto-generated) and `models.ts` (domain types & Indonesian label maps)
- `supabase/` — `config.jsonc`, `migrations/0001..0004`, `functions/admin-users/`, `scripts/seed-admin.ts`, `seed.sql`, `tests/database/`
- `docs/` — `spec.md`, `implementation_plan.md`, `progress.md`

## Common Commands
| Task | Command |
|---|---|
| Dev server | `npm run dev` |
| Type-check & build | `npm run build` (`tsc -b && vite build`) |
| Lint | `npm run lint` (`oxlint`) |
| Format | `npm run format` (`prettier --write src`) |
| Unit tests | `npm test` (`vitest run`, `src/**/*.test.ts` in Node env) |
| Local Supabase | `npm run db:start` / `npm run db:stop` / `npm run db:reset` |
| DB & RLS tests | `npm run db:test` (`supabase test db`) |
| Regenerate DB types | `npm run gen:types` (writes `src/types/database.ts`) |
| Seed Super Admin | `npm run seed:admin` (uses `.env.seed` if present) |
| Serve Edge Functions | `npm run functions:serve` |

Requires `.env.local` (copied from `.env.example`) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or target-specific `VITE_SUPABASE_LOCAL_*` / `VITE_SUPABASE_CLOUD_*` keys).

## Key Architecture & Conventions
- **Formatting & TypeScript**: No semicolons, single quotes, trailing commas (`all`), 100-char line width. Strict TS with `verbatimModuleSyntax` (always use `import type` for types), `erasableSyntaxOnly`, `noUnusedLocals`, and `noUnusedParameters`. Always use the `@/*` path alias for `src/*`.
- **UI & Locale**: All user-facing copy, validation messages, and routes are in **Bahasa Indonesia**. Use `src/lib/format.ts` (`formatRupiah`, `formatTanggal`, `namaBulan`) for display and `src/lib/period.ts` (`todayWIB`, `nowWIB`, `periodKey`, `periodLabel`) for **WIB (`Asia/Jakarta`)** date/period calculations.
- **Auth & Roles**:
  - Username login maps to synthetic email `username@kartar.local` (`usernameToEmail`).
  - Access `role` (`super_admin | admin | anggota`) is separate from org `position` (`ketua | sekretaris | bendahara | anggota`).
  - Master data (`members`, `settings`, `dues_categories`) writes are `super_admin`-only; only one active `super_admin` is allowed (transfer via `transfer_super_admin` RPC). Transactional data allows CRUD for `admin` & `super_admin`; `anggota` is read-only (general info + own records).
  - Account actions (`create`, `reset_password`, `deactivate`, `reactivate`, `update_username`) must go through the `admin-users` Edge Function—never expose the service role key to the client.
- **Data Access & Errors**:
  - Put Supabase queries/mutations in `src/hooks/` and unwrap `{ data, error }` with `unwrap()` from `@/lib/unwrap`.
  - Global error toasts are handled in `src/lib/query.ts`; opt out per mutation via `meta: { silent: true }`.
  - Complex business logic lives in Postgres views/RPCs (`v_dues_bills`, `v_savings_balance`, `record_dues_payment`, `withdraw_all_savings`, `attendance_recap`, `transfer_super_admin`).
  - Never hand-edit `src/types/database.ts`; add a new SQL migration and run `npm run gen:types`.
- **Security & UI Components**:
  - Always render stored rich text (`minutes_html`) through DOMPurify (`RichTextView` in `src/components/RichTextEditor.tsx`).
  - Keep `src/components/ui/` aligned with shadcn/ui conventions.

## Verification Before Finishing
- Run `npm run lint`, `npm test`, and `npm run build` after frontend changes.
- Run `npm run db:reset && npm run db:test` and `npm run gen:types` after SQL migration changes.

