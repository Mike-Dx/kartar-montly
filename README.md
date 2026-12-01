# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## How to Start Project

### Prerequisites

- **Node.js** (v22.6+ recommended for running TypeScript seed scripts directly)
- **Docker** (running, required by local Supabase)

### 1. Install dependencies

```bash
npm install
```

### 2. Start local Supabase

```bash
npm run db:start
```

Check the local credentials (`Project URL`, `Publishable`, `Secret`) with:

```bash
npx supabase status
```

> **Note:** Seeing `Not linked.` is normal for local development.

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_TARGET` to `local` or `cloud`:

```bash
cp .env.example .env.local
```

```env
# Switch between 'local' and 'cloud'
VITE_SUPABASE_TARGET=local

# Local Supabase (from `npx supabase status`)
VITE_SUPABASE_LOCAL_URL=http://127.0.0.1:54321
VITE_SUPABASE_LOCAL_PUBLISHABLE_KEY=<Publishable-key-from-supabase-status>

# Cloud Supabase (from Supabase Dashboard -> Project Settings -> API Keys)
VITE_SUPABASE_CLOUD_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_CLOUD_PUBLISHABLE_KEY=<cloud-publishable-key>
```

To switch between local and cloud, change `VITE_SUPABASE_TARGET` (`local` or `cloud`) in `.env.local` and restart the dev server. Direct `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` variables are also supported as fallbacks (useful for production hosting).

### 4. Seed the first Super Admin

Create a `.env.seed` file with your local and/or cloud secret keys:

```env
SUPABASE_TARGET=local

SUPABASE_LOCAL_URL=http://127.0.0.1:54321
SUPABASE_LOCAL_SECRET_KEY=<Secret-key-from-supabase-status>

# SUPABASE_CLOUD_URL=https://<project-ref>.supabase.co
# SUPABASE_CLOUD_SECRET_KEY=<cloud-secret-key>

# Optional overrides:
# ADMIN_USERNAME=admin
# ADMIN_PASSWORD=admin123
# ADMIN_FULL_NAME=Admin
```

Then run:

```bash
npm run seed:admin
```

Default credentials: username `admin`, password `admin123` (change after first login).

### 5. Start the development server

```bash
npm run dev
```

This runs both the Vite dev server and local Supabase Edge Functions (`supabase functions serve`) concurrently.

### Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server and Supabase Edge Functions concurrently |
| `npm run functions:serve` | Serve Supabase Edge Functions standalone |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run Oxlint |
| `npm test` | Run Vitest unit tests |
| `npm run db:stop` | Stop local Supabase containers |
| `npm run db:reset` | Reset local database and re-run migrations |
| `npm run db:test` | Run database & RLS tests (`pgTAP`) |
| `npm run gen:types` | Regenerate `src/types/database.ts` from local DB |

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
