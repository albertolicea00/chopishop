# Frontend

## Routes

- `/`: discovery feed with text search, category, province, currency, condition, followed-seller, and delivery filters.
- `/p/[id]`: listing detail, gallery, seller profile links, and contact actions.
- `/@[username]`: seller storefront with active/sold listings, catalog search, list/grid choice, follow, and reviews.
- `/login` and `/registro`: local demo session flows pending Supabase Auth integration.
- `/favoritos`: saved demo listings.
- `/dashboard`, `/dashboard/listings`, `/dashboard/listings/new`, `/dashboard/settings`: seller demo management.
- `/admin`: local moderation demo; production access must be enforced server-side.

## UI conventions

Use Spanish for visible copy. Keep all source identifiers and technical comments in English. Brand colors are `#135238`, `#00E676`, `#B8F032`, `#1B1F1E`, and `#F6F8F7`. Respect mobile safe-area insets and use compact media in data-saver mode.

## PWA and images

The manifest and service worker live in `frontend/public/`. The browser compressor creates WebP thumbnails and full variants. Demo images are stored locally; production media must upload to Supabase Storage and store URLs rather than data URLs.

## Local development

From `frontend/`, run `npm install`, `npm run dev`, and `npm run typecheck`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for future client integration. No server secret belongs in the browser environment.
