drop policy if exists listings_read on public.listings;
create policy listings_read on public.listings
for select
using (status in ('active', 'sold') or auth.uid() = seller_id);

create policy categories_admin_manage on public.categories
for all to authenticated
using (public.is_admin())
with check (public.is_admin());
