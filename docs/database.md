# Database and Supabase

## Project

- Project name: `Chopi Shop`
- Project ref: `kdgwdqkkssltekrrtwhp`
- Region: `us-east-1`
- Keep this project linked; do not link the unrelated `Link X Link` project.

## Tables

- `profiles`: public seller identity and reputation, keyed by the Auth user UUID.
- `categories`: seeded marketplace categories.
- `listings`: UUID-keyed products with price, location, status, media metadata, and engagement counters.
- `follows` and `favorites`: social graph and saved listings.
- `reviews`: one review per reviewer/seller pair.
- `reports`: moderation queue with one report per user and target.
- `listing_events`: private seller activity for views and WhatsApp contacts.

## Security and lifecycle

Tables use RLS. Public reads are limited by their policies; owner writes require `auth.uid()` ownership. Profile role and verification fields are protected from browser-side escalation. Storage bucket `chopi-media` is public-read and authenticated uploads are constrained to the caller's UUID folder.

Auth triggers create profiles. Other triggers maintain follower and review aggregates. RPCs increment listing views and WhatsApp contacts while writing private daily activity events. A security-definer `is_admin()` helper keeps RLS policies from recursively querying profiles.

## Migrations

Create a new timestamped SQL file under `supabase/migrations/` for every schema change. Do not rewrite migrations after they have been applied. Production is at migration `202612090008`; changes are forward-only. The initial schema is `202612090001_schema.sql`; category seed values are also included there so production receives them through `supabase db push`. `supabase/seed.sql` supports local development.
`supabase/config.toml` is the tracked portable CLI configuration. The installed current CLI also generates a machine-local `config.jsonc`; it is ignored to avoid committing generated provider-secret templates.
