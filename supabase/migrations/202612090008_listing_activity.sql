create table public.listing_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('view', 'whatsapp')),
  created_at timestamptz not null default now()
);

create index listing_events_seller_created_idx
  on public.listing_events(seller_id, created_at desc);

alter table public.listing_events enable row level security;
create policy listing_events_seller_read on public.listing_events
for select to authenticated
using (seller_id = auth.uid());

create or replace function public.increment_listing_view(listing_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare target_seller uuid;
begin
  update public.listings
  set views_count = views_count + 1
  where id = listing_uuid and status = 'active'
  returning seller_id into target_seller;

  if target_seller is not null then
    insert into public.listing_events(listing_id, seller_id, event_type)
    values (listing_uuid, target_seller, 'view');
  end if;
end;
$$;

create or replace function public.increment_whatsapp_click(listing_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare target_seller uuid;
begin
  update public.listings
  set whatsapp_clicks = whatsapp_clicks + 1
  where id = listing_uuid and status = 'active'
  returning seller_id into target_seller;

  if target_seller is not null then
    insert into public.listing_events(listing_id, seller_id, event_type)
    values (listing_uuid, target_seller, 'whatsapp');
  end if;
end;
$$;

revoke all on function public.increment_listing_view(uuid) from public;
revoke all on function public.increment_whatsapp_click(uuid) from public;
grant execute on function public.increment_listing_view(uuid) to anon, authenticated;
grant execute on function public.increment_whatsapp_click(uuid) to anon, authenticated;
