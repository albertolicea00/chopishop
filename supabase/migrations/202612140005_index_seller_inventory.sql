create index listings_seller_inventory_created_idx
  on public.listings(seller_id, created_at desc, id desc);
