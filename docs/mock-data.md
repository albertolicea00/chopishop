# Browser mock repository

`frontend/src/lib/mock-data.ts` is the demo repository. It combines seeded products with user-created or updated products stored in browser local storage. Favorites, follows, reviews, settings, reports, verification flags, bump cooldowns, and the demo session use separate `chopi_mock_*` keys.

This data is per browser and per device, can be cleared by the user, is editable by the user, and is not shared between accounts. It is not suitable for production, moderation evidence, authentication, authorization, or analytics. Replace each mock operation with an authenticated Supabase repository call before relying on cross-device or server-backed behavior.

Product photo data URLs are intentionally demo-only. Production should upload compressed WebP variants to the `chopi-media` bucket and persist object URLs/paths.
