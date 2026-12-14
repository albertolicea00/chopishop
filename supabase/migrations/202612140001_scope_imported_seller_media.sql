drop policy if exists media_admin_delete_seeded_listings on storage.objects;

create policy media_admin_delete_seeded_listings on storage.objects
for delete to authenticated
using (
  bucket_id = 'chopi-media'
  and public.is_admin()
  and (
    exists (
      select 1
      from public.listings listing
      where listing.is_seeded
        and listing.id::text = (storage.foldername(name))[2]
    )
    or exists (
      select 1
      from public.imported_sellers seller
      where (storage.foldername(name))[1] = 'imported_sellers'
        and (storage.foldername(name))[2] = seller.id::text
        and (
          split_part(split_part(seller.avatar_url, '/storage/v1/object/public/chopi-media/', 2), '?', 1) = name
          or split_part(split_part(seller.cover_url, '/storage/v1/object/public/chopi-media/', 2), '?', 1) = name
        )
    )
  )
);
