# Architecture

Chopi is a mobile-first marketplace for Cuba. The repository separates the Next.js web application, reusable domain data, Supabase database assets, and supporting documentation and branding.

## Repository layout

```text
chopishop/
├── AGENTS.md                    # Repository-wide engineering and language rules
├── CONTRIBUTING.md              # Local setup and contribution workflow
├── api/                         # Reserved for future API services
├── assets/branding/             # Source SVG brand assets
├── docs/                        # Architecture, frontend, database, and deployment guides
├── frontend/
│   ├── public/                  # PWA files and public branding copies
│   └── src/
│       ├── app/                 # App Router pages and route handlers
│       ├── components/          # Shared UI and navigation
│       ├── hooks/               # Reusable client-side behavior
│       └── lib/                 # Supabase clients, listing access, and domain helpers
├── mobile/                      # Reserved for a future mobile client
├── shared/
│   ├── constants/               # Cuba locations and currencies
│   └── schemas/                 # Shared listing contracts and validation
└── supabase/
    ├── migrations/              # Forward-only PostgreSQL schema changes
    ├── seed.sql                 # Starter category data
    └── config.toml              # Supabase CLI configuration
```

`api/` and `mobile/` are placeholders; the current product runtime is the Next.js app in `frontend/`. Branding sources live in `assets/branding/`; their public copies are served from `frontend/public/branding/`.

## Code ownership and boundaries

- `frontend/src/app/` owns route composition and page-level behavior. Route folders map to public product, account, seller, and administration URLs.
- `frontend/src/components/` owns reusable interface elements. `frontend/src/hooks/` owns reusable browser interactions such as image compression.
- `frontend/src/lib/` owns browser/server Supabase clients, listing access, and formatting/domain helpers. Keep credentials and privileged authorization out of browser code.
- `shared/` is the canonical home for cross-package constants, types, and validation schemas. Avoid copying domain data into the frontend. The Vercel project currently uploads `frontend/` independently, so runtime constants needed by that build may need a synchronized frontend copy until builds move to the workspace root.
- `supabase/migrations/` owns versioned database changes; `seed.sql` contains starter data. Add forward migrations and preserve RLS as the database authorization boundary.
- `docs/` records architecture and operational behavior. Update the relevant guide when the implementation changes.

## Runtime

- `frontend/` runs Next.js App Router with React and strict TypeScript.
- Supabase provides PostgreSQL, Auth, and Storage. The hosted project ref is `kdgwdqkkssltekrrtwhp` in `us-east-1`.
- Vercel hosts the Next.js app from the `frontend/` root directory in project `chopishop`; GitHub pushes deploy automatically.

## Data flow

The feed and seller views read listings, profiles, imported display-only sellers, categories, follows, favorites, reviews, and metrics from Supabase. Email/password and Google OAuth sessions use Supabase Auth. Seller writes go through the browser Supabase client and are constrained by RLS. Listing and profile images are compressed in the browser and uploaded to the caller's Storage folder. Views and contact events use database RPCs to update counters and private seller activity events. Seeded listings have no Auth owner and remain separately identifiable for later cleanup.

## Security boundaries

Middleware gates seller and administrator routes for navigation, while Supabase RLS enforces data access. Public profile data includes seller contact details intentionally displayed on public storefronts. Storage uploads are restricted to the authenticated user's UUID folder. The service-role key must never be exposed to browser code or `NEXT_PUBLIC_` variables. Browser UI checks do not replace trusted authorization.

## Low-data and offline behavior

The marketplace uses lazy-loaded thumbnails, browser-compressed WebP images, and a global data-saver preference. The service worker caches only the static application shell and versioned static assets. It must not cache authenticated pages, RSC payloads, API responses, or user-specific media. See [Frontend](./frontend.md) for the route and interaction details.
