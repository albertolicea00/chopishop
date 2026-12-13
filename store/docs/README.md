# Store app

The buyer-facing marketplace and public seller storefronts live in `store/web`. This is the main public Chopi website and the source UI used by the native mobile wrapper in `store/mobile`.

## Web routes

- `/`: listing discovery and filters.
- `/p/[id]`: listing details, seller contact, favorites, follow, and sharing.
- `/@[username]` and `/tiendas/[slug]`: seller storefronts.
- `/favoritos`: saved listings.
- `/login`, `/registro`, `/recuperar-contrasena`, and `/restablecer-contrasena`: buyer and seller account flows.

The web app uses shared components and domain helpers from `shared/ui` and canonical domain data from `shared/`. Run it with `make dev-store` from the repository root.

## Configuration

Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_STORE_URL`, `NEXT_PUBLIC_ADMIN_URL`, and `NEXT_PUBLIC_CONTROL_URL` in `store/web/.env.local` and the matching Vercel project. See the root [deployment guide](../../docs/deployment.md).

## Mobile wrapper

Capacitor sources and platform projects belong in `store/mobile`. See [mobile setup](./mobile.md). Mobile-specific code should add device integration around the same web UI instead of duplicating marketplace screens.
