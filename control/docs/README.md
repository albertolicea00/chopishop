# Chopi shop control

The control Next.js app lives in `control/web` and handles Chopi shop operations. It is a separate Vercel project from the seller workspace; it is not a global platform super-admin surface.

## Routes and ownership

- `/admin`: report moderation, seller verification, category management, and seeded-content counts/removal.
- `/admin/importar`: idempotent JSON import of temporary listings and display-only seller profiles.
- `/login` and `/auth/callback`: staff sign-in on this project's origin.

Middleware checks for an authenticated profile with the `admin` role as a navigation convenience. Database RLS and trusted server code remain authoritative. Temporary listings are marked `is_seeded` and must only be removed after the agreed active-user milestone; see the root [seeded listings guide](../../docs/seeded-listings.md).

## Local and hosted configuration

Run `make dev-control` from the repository root. Configure the same public Supabase URL and anon/publishable key as the other apps, plus `NEXT_PUBLIC_CONTROL_URL`. Vercel Root Directory: `control/web`; include source files outside that directory for `shared/ui` and the root npm workspace. See the root [deployment guide](../../docs/deployment.md).
