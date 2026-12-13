# Seller workspace

The seller-facing Next.js app lives in `admin/web` and is deployed independently from the public marketplace. It reuses the same Supabase project and shared UI package as `store/web`.

## Routes

- `/dashboard`: seller metrics and listing summary.
- `/dashboard/listings`: inventory status, edit, bump, and removal actions.
- `/dashboard/listings/new`: listing creation and image upload.
- `/dashboard/listings/[id]/edit`: listing updates.
- `/dashboard/settings`: seller profile, storefront, and contact settings.
- `/login` and `/auth/callback`: sign-in on this project's origin.

The workspace is for sellers managing their own stores. Supabase RLS enforces ownership of listings, profile data, and media. Middleware only redirects unauthenticated visits; it is not the data authorization boundary.

## Local and hosted configuration

Run `make dev-admin` from the repository root. Configure the same public Supabase URL and anon/publishable key as the store app, plus `NEXT_PUBLIC_ADMIN_URL`. Each project origin has its own Supabase Auth cookie; sellers sign in separately on this app until a custom-domain shared-cookie design is adopted.

Vercel Root Directory: `admin/web`. Include source files outside that directory so npm can resolve `shared/ui` and the root workspace lockfile. See the root [deployment guide](../../docs/deployment.md).
