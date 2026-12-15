# Frontend projects

Chopi has three Next.js projects in the same npm monorepo. They share UI and domain code through `shared/ui` and `shared/`.

- `store/web` is the buyer marketplace, account app, and public storefront.
- `admin/web` is the seller workspace.
- `control/web` serves shop operations/moderation to `admin` and restricted global marketplace settings to `platform_admin`.

## Production routes

- `/`: Supabase-backed discovery feed with search, category, province, currency, condition, followed-seller, and delivery filters.
- `/p/[id]`: listing detail, image gallery, seller storefront link, favorites, follow action, and WhatsApp/phone/Telegram contact.
- `/@[username]`: public seller storefront with active and sold listings, catalog search, grid/list choice, follow action, and reviews.
- `/tiendas/[slug]`: display-only storefront for seeded listings, without a synthetic Auth account.
- `/login` and `/registro`: Supabase Auth email/password and Google OAuth flows with confirmation-email resend. Google OAuth requires enabling the Google provider in Supabase with credentials from Google Cloud.
- `/recuperar-contrasena` and `/restablecer-contrasena`: email recovery and authenticated password update through the PKCE callback.
- `/favoritos`: authenticated user's saved listings.
- `admin/web /dashboard`: seller metrics and inventory.
- `admin/web /dashboard/listings`: listing status, price, stock, bump, full editing, and removal actions.
- `admin/web /dashboard/listings/new`: WebP image compression, Storage upload, and listing creation.
- `admin/web /dashboard/settings`: public store profile, avatar/cover uploads, and contact settings.
- `control/web /admin`: report moderation, seller verification, and category management. Report actions are available on listings and profiles. Middleware is a convenience gate; RLS remains authoritative.
- `control/web /admin/importar`: idempotent JSON import of temporary listings and display-only seller profiles; each item requires a stable source reference.
- `control/web /platform/config`: audited seller listing limits for `platform_admin`. Database triggers enforce limits on creates and reactivation; middleware is only a navigation gate.

## UI and accessibility

Keep Spanish for visible copy and English for source identifiers and comments. The application is light-mode only. Brand colors are `#135238`, `#00E676`, `#B8F032`, `#1B1F1E`, and `#F6F8F7`. Respect mobile safe areas, use at least 44px touch targets, and honor reduced-motion preferences.

## Low-data and offline behavior

The feed reads category and province choices independently from inventory and paginates listings in batches of 24. Listing images use thumbnail URLs and lazy loading. The global data-saver preference hides listing and seller media across the feed, detail, favorites, storefront, and inventory views. Browser compression creates 400px WebP thumbnails and 1080px WebP detail images before upload.

The service worker caches the static application shell and versioned Next.js scripts/styles/fonts only. It must never cache authenticated pages, RSC payloads, API responses, or user-specific media. Navigation is network-first and falls back to the static offline page; only the public home shell is available offline.

## Local development

See the root [Contributing guide](../CONTRIBUTING.md) for prerequisites, environment setup, and development commands.
