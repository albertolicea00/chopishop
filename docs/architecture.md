# Architecture

Chopi is a mobile-first marketplace for Cuba. The repository separates the Next.js web application, shared location and currency data, Supabase SQL, and reserved API/mobile packages.

## Runtime

- `frontend/` runs Next.js App Router with React and TypeScript.
- `shared/` owns Cuba location data, currency definitions, and validation schemas.
- Supabase provides PostgreSQL, Auth, and Storage. The hosted project ref is `kdgwdqkkssltekrrtwhp` in `us-east-1`.
- Vercel hosts the Next.js app from the `frontend/` root directory in project `chopishop`; GitHub pushes deploy automatically.

## Data flow

The feed and seller views read listings, profiles, categories, follows, favorites, reviews, and metrics from Supabase. Email/password sessions use Supabase Auth. Seller writes go directly from the browser client through RLS. Listing/profile images are compressed in the browser and uploaded to the caller's Storage folder. Views and WhatsApp contacts go through database RPCs that update counters and private seller activity events.

## Security boundaries

Middleware gates seller and administrator routes for navigation, while Supabase RLS enforces data access. Public profile data includes seller contact details intentionally displayed on public storefronts. Storage uploads are restricted to the authenticated user's UUID folder. The service-role key is never exposed to browser code or `NEXT_PUBLIC_` variables.
