# Temporary seeded listings

Use seeded listings to populate the marketplace before it has enough active sellers. A seeded listing is marked with `listings.is_seeded = true` and references an `imported_sellers` row. Imported seller rows contain public display details only; they are not linked to `auth.users` and cannot sign in, follow stores, or leave reviews.

## Import shape

Use **Control → Importar publicaciones** at `https://chopishop-console.vercel.app/admin/importar` to upload or paste a JSON array of announcements. The importer validates the batch, reuses seller rows by slug, and upserts listings by `source_ref`, so retrying the same batch does not create duplicates. A batch can contain up to 200 listings.

Each array item has a `seller` object and the listing fields shown by the form's example. Create one display identity per seller and attach one or more listings to it. `source_ref` must remain stable for the same original listing. For every listing:

- Set `seller_id` to `NULL`.
- Set `imported_seller_id` to the imported seller UUID.
- Set `is_seeded` to `true`.
- Use an existing `categories.id` and valid Cuba province and municipality values.
- Store image variants in the normal `images` JSON shape (`thumb_url` and `full_url`). Empty image arrays are allowed.
- Use HTTPS image, avatar, and cover URLs.
- If an imported avatar or cover uses `chopi-media` storage and should be deleted with its profile, store it under `imported_sellers/<imported_seller_id>/`. The cleanup deliberately leaves external media and files in real sellers' folders alone.
- Keep prices, condition, stock, and contact details accurate to the original announcement.

The database enforces this source pairing: real listings require an Auth-backed seller and no imported seller; seeded listings require an imported seller and no Auth-backed seller. The admin RLS policy is required to create imported seller and seeded listing rows.

The app marks imported listings and their display-only storefronts as imported. Imported sellers do not receive fabricated ratings or follower counts and cannot sign in, follow stores, or leave reviews. Their listings can still be saved, reported, and contacted when the imported record has contact details. The admin dashboard shows how many temporary listings remain.

## Removal after launch goals

When the agreed active-user milestone is reached, use **Control → Retirar contenido temporal**. It removes matching listing and imported seller media through the Storage API, then deletes the seeded listings and imported seller profiles. It keeps real seller listings and moderation reports intact.

For manual cleanup, first remove any seeded image objects from the `chopi-media` bucket through the Storage API. Then remove the seeded database rows:

```sql
delete from public.listings where is_seeded = true;
delete from public.imported_sellers;
```

Listing deletion cascades to favorites and activity rows. Reports use a polymorphic target and are retained for moderation history. The source flag keeps this cleanup isolated from real seller listings. Do not run the cleanup until the launch milestone is met and the seeded content is no longer needed.

## Pending source material

No announcement data is bundled with the app. Import only listings and contact details that Chopi is allowed to publish. Keep the source file and a record of its origin with the import work so that corrections and removal can be traced.
