# Browser mock repository

`shared/ui/src/lib/mock-data.ts` contains the original browser-only demo fixtures and local-storage helpers. Production route components do not import this module; the live marketplace reads and writes Supabase data through the client and RLS policies.

The fixtures remain useful for isolated UI experiments only. They are per browser and device, editable by the user, and are not shared between accounts. Never use them for production authentication, authorization, moderation, listing state, or analytics.

Production images are compressed into WebP variants and uploaded to the `chopi-media` Storage bucket. Listing rows store the resulting public URLs.
