# Contributing to Chopi

Thank you for helping improve Chopi. This guide covers the local setup and the contribution workflow. Repository structure and system boundaries are documented in [docs/architecture.md](./docs/architecture.md).

## Prerequisites

- Node.js 20 or newer and npm for web development; Node.js 24 or newer for Capacitor 9 mobile work.
- Git.
- Android Studio and an Android SDK for Android builds; macOS with Xcode 27 or newer for iOS builds.
- Supabase CLI only when working with database migrations or the local Supabase stack.

## Set up the web apps

From the repository root:

```bash
npm install
Copy-Item .env.example store/web/.env.local
Copy-Item .env.example admin/web/.env.local
Copy-Item .env.example control/web/.env.local
```

Fill in the browser-safe Supabase values in `.env.local` when the feature needs a Supabase connection:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
```

Start each app from the repository root:

```bash
npm run dev:store
npm run dev:admin
npm run dev:control
```

The apps run at `http://localhost:3000`, `http://localhost:3001`, and `http://localhost:3002`.

## Supabase development

The configured hosted project is Chopi Shop, ref `kdgwdqkkssltekrrtwhp`, in `us-east-1`. Never link this repository to the unrelated `Link X Link` project.

Database changes belong in new, timestamped files under `supabase/migrations/`. Do not edit migrations that have already been applied. Review a remote migration plan before applying it:

```bash
supabase db push --remote --dry-run
supabase db push --remote
```

Never put service-role or secret keys in frontend code, `.env.example`, or any `NEXT_PUBLIC_` variable. Enforce access in trusted server code and Supabase RLS; UI checks alone are not authorization. See [docs/database.md](./docs/database.md) for schema and policy details.

## Before submitting

Run these checks from the repository root after relevant changes:

```bash
npm run typecheck
npm run build
```

Also review the changed files and update the relevant documentation when behavior, setup, schema, or deployment changes.

## Contribution conventions

- Write identifiers and code comments in English. Keep user-facing product copy in Spanish.
- Preserve strict TypeScript and the low-data mobile experience. Lazy-load marketplace images, prefer thumbnails, and respect the data-saver preference.
- Keep reusable UI in `shared/ui/` and canonical domain values in `shared/` instead of duplicating them across apps.
- Do not commit credentials, `.env.local`, generated output, or user data.
- Use Conventional Commit prefixes: `feat:`, `fix:`, `docs:`, `build:`, `chore:`, or `refactor:`.
