create table public.imported_sellers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9_]{3,40}$'),
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  bio text,
  province text,
  municipality text,
  whatsapp text,
  telegram text,
  phone text,
  avatar_url text,
  cover_url text,
  created_at timestamptz not null default now()
);

alter table public.listings
  alter column seller_id drop not null,
  add column imported_seller_id uuid references public.imported_sellers(id) on delete cascade,
  add column is_seeded boolean not null default false,
  add column source_ref text unique;

alter table public.listings
  add constraint listings_seller_source_check check (
    (is_seeded and seller_id is null and imported_seller_id is not null)
    or (not is_seeded and seller_id is not null and imported_seller_id is null)
  );
alter table public.listings
  add constraint listings_seeded_source_ref_check check (
    (is_seeded and source_ref is not null and length(trim(source_ref)) > 0)
    or (not is_seeded and source_ref is null)
  );

create index listings_imported_seller_idx
  on public.listings(imported_seller_id, status, created_at desc)
  where imported_seller_id is not null;

alter table public.imported_sellers enable row level security;
grant select on public.imported_sellers to anon, authenticated;
grant insert, update, delete on public.imported_sellers to authenticated;

create policy imported_sellers_public_read on public.imported_sellers
for select using (true);
create policy imported_sellers_admin_manage on public.imported_sellers
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy listings_admin_read on public.listings
for select to authenticated
using (public.is_admin());
create policy listings_admin_insert on public.listings
for insert to authenticated
with check (public.is_admin());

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
      where split_part(split_part(seller.avatar_url, '/storage/v1/object/public/chopi-media/', 2), '?', 1) = name
         or split_part(split_part(seller.cover_url, '/storage/v1/object/public/chopi-media/', 2), '?', 1) = name
    )
  )
);
