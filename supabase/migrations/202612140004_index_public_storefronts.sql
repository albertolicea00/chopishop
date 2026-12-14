create index listings_public_seller_created_idx
  on public.listings(seller_id, created_at desc, id desc)
  where seller_id is not null and status in ('active', 'sold');

create index listings_public_imported_seller_created_idx
  on public.listings(imported_seller_id, created_at desc, id desc)
  where imported_seller_id is not null and status in ('active', 'sold');

create index reviews_seller_created_idx
  on public.reviews(seller_id, created_at desc, id desc);
