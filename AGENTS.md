# Chopi repository instructions

These instructions apply to the entire monorepo.

## Language and naming

- Write all code identifiers in English: variables, functions, types, components, hooks, routes, database objects, policies, RPCs, and code comments.
- Keep user-facing product copy in Spanish because Chopi serves Cuba. Province, municipality, and category values remain in their customary Spanish forms.
- Write technical documentation in English. Spanish UI wording may be documented with examples.
- Use `camelCase` for values and functions, `PascalCase` for types and React components, `SCREAMING_SNAKE_CASE` for environment variables, and `snake_case` for PostgreSQL objects.

## Monorepo layout

- `store/web/`: Next.js App Router marketplace, accounts, and public seller storefronts.
- `store/mobile/`: Capacitor native wrappers that reuse the storefront web experience.
- `admin/web/`: separate Next.js seller workspace for listings and shop management.
- `control/web/`: separate Next.js Chopi shop operations/moderation app with a restricted developer platform-settings area. `admin` and `platform_admin` are separate roles; this is not a database or hosting super-admin.
- `shared/ui/`: reusable React UI, hooks, Supabase helpers, and styles.
- `shared/`: canonical shared TypeScript constants, types, and validation schemas. Do not duplicate shared domain data in an app.
- `supabase/`: versioned SQL migrations, seed data, and Supabase CLI configuration. Never edit an already-applied migration; add a forward migration instead.
- `assets/branding/`: source SVG brand assets. Public copies served by the storefront live in `store/web/public/branding/`.
- `docs/`: architecture, schema, frontend, local mock, and deployment documentation.

## Engineering requirements

- Preserve strict TypeScript. Run `npm run typecheck` from the repository root after TypeScript changes.
- Keep the low-data mobile experience: lazy-load product media, prefer thumbnails, and respect the global data-saver preference.
- Keep secrets out of source control. Only public browser-safe Supabase configuration may use `NEXT_PUBLIC_` variables. Never put a service-role key in frontend code or deployment browser variables.
- Enforce authorization in Supabase RLS and trusted server code; UI checks are not authorization.
- Treat browser `localStorage` data as demo-only and untrusted. Production state belongs in Supabase.
- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `build:`, `chore:`, or `refactor:`.
- Do not claim a build or deployment succeeded without checking its result and URL.

## Deployment targets

- Vercel projects share this repository: `chopishop` rooted at `store/web`, `chopishop-admin` rooted at `admin/web`, and `chopishop-console` rooted at `control/web`.
- Each Vercel app must include source files outside its root so it can compile `shared/ui/` and use the root npm workspace lockfile.
- Supabase project: `chopishop`, ref `kdgwdqkkssltekrrtwhp`, region `us-east-1`.
- Never link this repository to the unrelated Supabase project `Link X Link`.
- The default free Vercel domains are project URLs, not nested subdomains. Branded subdomains require an owned domain and DNS control.
- Vercel Git integration deploys commits pushed to `main`; local commits do not deploy. Keep workspace dependencies explicit so Vercel can skip unaffected apps, and expect changes to `shared/ui/` to affect all three projects. Do not add GitHub Actions just to deploy these apps.
