# Database and Supabase

## Project

- Project name: `Chopi Shop`
- Project ref: `kdgwdqkkssltekrrtwhp`
- Region: `us-east-1`
- Keep this project linked; do not link the unrelated `Link X Link` project.

## Tables

- `profiles`: public seller identity and reputation, keyed by the Auth user UUID.
- `categories`: seeded marketplace categories.
- `listings`: UUID-keyed products with price, location, status, media metadata, and engagement counters. Seller inventory uses stable creation-time pages and a dedicated index.
- `follows` and `favorites`: social graph and saved listings.
- `reviews`: one review per reviewer/seller pair.
- `reports`: moderation queue with one report per user and target. Pending reports are indexed by creation time and ID for stable, bounded admin pagination.
- `listing_events`: private seller activity for views and WhatsApp contacts. The seller dashboard reads its seven-day chart through an authenticated aggregate RPC rather than downloading individual events.
- `imported_sellers`: public display profiles for temporary seeded listings; these rows are not Auth accounts.

## Security and lifecycle

Tables use RLS. Public reads are limited by their policies; owner writes require `auth.uid()` ownership. Public listing queries use an explicit projection and omit importer-only fields such as `source_ref`. Report inserts must target an existing profile or a public active/sold listing. Profile role, verification, and reputation fields are protected from browser-side escalation. Storage bucket `chopi-media` is public-read and authenticated uploads are constrained to the caller's UUID folder. Admin deletion for seeded media is limited to seeded listing objects or imported seller media inside the matching `imported_sellers/<seller_id>/` folder.

Auth triggers create profiles. Other triggers maintain follower and review aggregates. RPCs increment listing views and WhatsApp contacts while writing private daily activity events. A security-definer `is_admin()` helper keeps RLS policies from recursively querying profiles.

## Migrations

Create a new timestamped SQL file under `supabase/migrations/` for every schema change. Do not rewrite migrations after they have been applied. As checked on 2026-12-14, production is at migration `202612090008`; migrations `202612090009_protect_marketplace_metrics.sql`, `202612090010_seeded_listing_sellers.sql`, `202612140001_scope_imported_seller_media.sql`, `202612140002_validate_report_targets.sql`, `202612140003_index_pending_reports.sql`, `202612140004_index_public_storefronts.sql`, `202612140005_index_seller_inventory.sql`, `202612140006_allow_trusted_role_management.sql`, and `202612140007_seller_dashboard_summary.sql` are pending review and application. The initial schema is `202612090001_schema.sql`; category seed values are also included there so production receives them through `supabase db push`. `supabase/seed.sql` supports local development.

Profile reputation aggregates and listing engagement counters are database-managed. Owners cannot write those fields directly; favorite triggers and the authorized listing RPCs maintain them. A seeded listing has `is_seeded = true`, a unique stable `source_ref`, a null Auth-backed `seller_id`, and an `imported_seller_id` pointing to a display-only seller profile. It is kept separate from real accounts and can be selected for later cleanup by its flag.
`supabase/config.toml` is the tracked portable CLI configuration. The installed current CLI also generates a machine-local `config.jsonc`; it is ignored to avoid committing generated provider-secret templates.
