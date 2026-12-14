create or replace function public.get_seller_dashboard_data()
returns table (
  total_views bigint,
  total_contacts bigint,
  active_listings bigint,
  total_favorites bigint,
  top_listings jsonb,
  activity jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce((
      select sum(listing.views_count)
      from public.listings listing
      where listing.seller_id = (select auth.uid())
    ), 0),
    coalesce((
      select sum(listing.whatsapp_clicks)
      from public.listings listing
      where listing.seller_id = (select auth.uid())
    ), 0),
    coalesce((
      select count(*)
      from public.listings listing
      where listing.seller_id = (select auth.uid())
        and listing.status = 'active'
    ), 0),
    coalesce((
      select sum(listing.favorites_count)
      from public.listings listing
      where listing.seller_id = (select auth.uid())
    ), 0),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', top_listing.id,
        'title', top_listing.title,
        'status', top_listing.status,
        'views', top_listing.views_count,
        'leads', top_listing.whatsapp_clicks,
        'favorites', top_listing.favorites_count
      ) order by top_listing.views_count desc, top_listing.id)
      from (
        select listing.id, listing.title, listing.status, listing.views_count,
          listing.whatsapp_clicks, listing.favorites_count
        from public.listings listing
        where listing.seller_id = (select auth.uid())
        order by listing.views_count desc, listing.id
        limit 6
      ) top_listing
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'event_day', to_char(daily.event_day, 'YYYY-MM-DD'),
        'event_type', daily.event_type,
        'event_count', daily.event_count
      ) order by daily.event_day, daily.event_type)
      from (
        select (listing_event.created_at at time zone 'America/Havana')::date as event_day,
          listing_event.event_type,
          count(*) as event_count
        from public.listing_events listing_event
        where listing_event.seller_id = (select auth.uid())
          and listing_event.created_at >= (
            (((now() at time zone 'America/Havana')::date - 6)::timestamp)
            at time zone 'America/Havana'
          )
        group by 1, 2
      ) daily
    ), '[]'::jsonb);
$$;

revoke all on function public.get_seller_dashboard_data() from public;
grant execute on function public.get_seller_dashboard_data() to authenticated;
