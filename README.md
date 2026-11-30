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

Check the local credentials (`API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`) with:

```bash
npx supabase status -o env
```

> **Note:** Seeing `Not linked.` is normal for local development. Using `-o env` is required in Supabase CLI v3 to display `ANON_KEY` and `SERVICE_ROLE_KEY` (the default table output only shows `Publishable` and `Secret` keys).

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_TARGET` to `local` or `cloud`:

```bash
cp .env.example .env.local
```

```env
# Switch between 'local' and 'cloud'
VITE_SUPABASE_TARGET=local

# Local Supabase (from `npx supabase status -o env`)
VITE_SUPABASE_LOCAL_URL=http://127.0.0.1:54321
VITE_SUPABASE_LOCAL_ANON_KEY=<ANON_KEY-from-supabase-status>

# Cloud Supabase (from Supabase Dashboard -> Project Settings -> API)
VITE_SUPABASE_CLOUD_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_CLOUD_ANON_KEY=<cloud-anon-key>
```

To switch between local and cloud, change `VITE_SUPABASE_TARGET` (`local` or `cloud`) in `.env.local` and restart the dev server. Direct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables are also supported as fallbacks (useful for production hosting).

### 4. Seed the first Super Admin

Create a `.env.seed` file with your local and/or cloud service role keys:

```env
SUPABASE_TARGET=local

SUPABASE_LOCAL_URL=http://127.0.0.1:54321
SUPABASE_LOCAL_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY-from-supabase-status>

# SUPABASE_CLOUD_URL=https://<project-ref>.supabase.co
# SUPABASE_CLOUD_SERVICE_ROLE_KEY=<cloud-service-role-key>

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

### 5. Serve Edge Functions (for member account management)

In a separate terminal, run:

```bash
npm run functions:serve
```

### 6. Start the development server

```bash
npm run dev
```

### Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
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
