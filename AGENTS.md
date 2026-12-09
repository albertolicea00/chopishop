# Chopi repository instructions

These instructions apply to the entire monorepo.

## Language and naming

- Write all code identifiers in English: variables, functions, types, components, hooks, routes, database objects, policies, RPCs, and code comments.
- Keep user-facing product copy in Spanish because Chopi serves Cuba. Province, municipality, and category values remain in their customary Spanish forms.
- Write technical documentation in English. Spanish UI wording may be documented with examples.
- Use `camelCase` for values and functions, `PascalCase` for types and React components, `SCREAMING_SNAKE_CASE` for environment variables, and `snake_case` for PostgreSQL objects.

## Monorepo layout

- `frontend/`: Next.js App Router application. Keep pages in `frontend/src/app`, reusable UI in `frontend/src/components`, and feature logic in `frontend/src/features` or `frontend/src/lib`.
- `shared/`: reusable TypeScript constants, types, and validation schemas. Do not duplicate shared domain data in the frontend.
- `supabase/`: versioned SQL migrations, seed data, and Supabase CLI configuration. Never edit an already-applied migration; add a forward migration instead.
- `assets/branding/`: source SVG brand assets. Public copies served by Next.js live in `frontend/public/branding/`.
- `docs/`: architecture, schema, frontend, local mock, and deployment documentation. Update the relevant document when behavior or setup changes.

## Engineering requirements

- Preserve strict TypeScript. Run `npm run typecheck` from `frontend/` after TypeScript changes.
- Keep the low-data mobile experience: lazy-load product media, prefer thumbnails, and respect the global data-saver preference.
- Keep secrets out of source control. Only public browser-safe Supabase configuration may use `NEXT_PUBLIC_` variables. Never put a service-role key in frontend code or deployment browser variables.
- Enforce authorization in Supabase RLS and trusted server code; UI checks are not authorization.
- Treat browser `localStorage` data as demo-only and untrusted. Production state belongs in Supabase.
- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `build:`, `chore:`, or `refactor:`.
- Do not claim a build or deployment succeeded without checking its result and URL.

## Deployment targets

- Vercel project: `chopishop`, root directory `frontend`, production domain `chopishop.vercel.app`.
- Supabase project: `chopishop`, ref `kdgwdqkkssltekrrtwhp`, region `us-east-1`.
- Never link this repository to the unrelated Supabase project `Link X Link`.

- Deployment note: the frontend root is uploaded independently to Vercel, so domain constants required at runtime must be imported from rontend/src/lib; keep shared/ as the canonical cross-package copy and update both copies together until the build is moved to a workspace root.
