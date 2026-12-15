# Architecture

Chopi is a mobile-first marketplace for Cuba. The repository is an npm monorepo with three independent Next.js web projects and a shared UI/domain package. They use one Supabase backend and can be deployed independently from the same Git repository.

## Repository layout

```text
chopishop/
├── admin/web/                   # Seller workspace: inventory, listings, metrics, and shop settings
├── assets/branding/             # Source SVG brand assets
├── control/web/                 # Shop operations/moderation and restricted developer platform settings
├── docs/                        # Architecture, schema, frontend, and deployment guides
├── shared/
│   ├── constants/               # Canonical Cuba locations and currencies
│   ├── schemas/                 # Shared domain contracts and validation
│   └── ui/                      # Shared React components, hooks, Supabase helpers, and styles
├── store/
│   ├── mobile/                  # Capacitor native wrapper for the storefront
│   └── web/                     # Buyer marketplace, accounts, and public seller storefronts
├── supabase/                    # Versioned migrations, seed data, and CLI configuration
├── package.json                 # npm workspace scripts
└── package-lock.json            # Shared dependency lockfile
```

## Application boundaries

- `store/web` is the public marketplace and buyer account app. Its PWA assets are in `store/web/public/`.
- `admin/web` is for sellers to manage their own listings and store details. Seller writes remain constrained by Supabase RLS.
- `control/web` provides operations/moderation to the `admin` role and global marketplace settings to the separate `platform_admin` role. The latter is not a database or hosting super-admin.
- `shared/ui` owns components, hooks, Supabase client helpers, and styling used by all three apps. `shared/` remains the canonical home for cross-project domain data and schemas.
- `store/mobile` packages the storefront experience for native Android and iOS shells while keeping the web app as the UI source.
- `supabase/migrations/` owns forward-only database changes. Do not edit an applied migration.

Each Next.js app has its own root layout, middleware, routes, and deployment lifecycle. Common UI and business helpers are workspace dependencies; keep authorization in Supabase RLS and trusted server code, not just in app routing.

## Runtime and deployment

- The apps run Next.js App Router with React and strict TypeScript.
- Supabase provides shared PostgreSQL, Auth, and Storage. The project ref is `kdgwdqkkssltekrrtwhp` in `us-east-1`.
- Vercel project roots are `store/web`, `admin/web`, and `control/web`; all three need the monorepo's shared source files enabled in project settings.
- Free Vercel project URLs are separate names such as `chopishop.vercel.app`, `chopishop-admin.vercel.app`, and `chopishop-console.vercel.app`. Branded nested subdomains require a domain Chopi controls.

## Security boundaries

Each app has a separate browser origin and therefore a separate Supabase session cookie. Users sign in separately to the store, seller workspace, and control app until Chopi has a custom domain and a deliberate shared-cookie design. Supabase RLS remains authoritative across all origins. The service-role key must never be exposed to browser code or `NEXT_PUBLIC_` variables.

## Low-data and offline behavior

The storefront uses lazy-loaded thumbnails, browser-compressed WebP images, and a global data-saver preference. Its service worker caches only the static application shell and versioned static assets. It must not cache authenticated pages, RSC payloads, API responses, or user-specific media. See [Frontend](./frontend.md) and [Deployment](./deployment.md).
