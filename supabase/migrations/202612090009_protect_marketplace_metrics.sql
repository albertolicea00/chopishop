create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Profile roles can only be changed through trusted administration';
  end if;

  if new.is_verified is distinct from old.is_verified then
    if coalesce(auth.role(), '') <> 'service_role' then
      if not public.is_admin() then
        raise exception 'Only administrators can change seller verification';
      end if;
    end if;
  end if;

  if (new.rating_avg is distinct from old.rating_avg
      or new.reviews_count is distinct from old.reviews_count
      or new.followers_count is distinct from old.followers_count) then
    if coalesce(auth.role(), '') <> 'service_role' and pg_trigger_depth() <= 1 then
      if not public.is_admin() then
        raise exception 'Seller reputation metrics are managed by Chopi';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.protect_listing_metrics()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(auth.role(), '') <> 'service_role' then
      if new.views_count <> 0
         or new.whatsapp_clicks <> 0
         or new.favorites_count <> 0
         or new.last_bumped_at is not null then
        raise exception 'Listing engagement metrics are managed by Chopi';
      end if;
    end if;
    new.bumped_at := now();
    return new;
  end if;

  if (new.views_count is distinct from old.views_count
      or new.whatsapp_clicks is distinct from old.whatsapp_clicks
      or new.favorites_count is distinct from old.favorites_count
      or new.bumped_at is distinct from old.bumped_at
      or new.last_bumped_at is distinct from old.last_bumped_at) then
    if coalesce(auth.role(), '') <> 'service_role'
       and current_setting('chopi.allow_listing_metrics', true) is distinct from 'on' then
      if not public.is_admin() then
        raise exception 'Listing engagement metrics are managed by Chopi';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger protect_listing_metrics
before insert or update on public.listings
for each row execute function public.protect_listing_metrics();

create or replace function public.sync_favorite_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('chopi.allow_listing_metrics', 'on', true);
  if tg_op = 'INSERT' then
    update public.listings
    set favorites_count = favorites_count + 1
    where id = new.listing_id;
    perform set_config('chopi.allow_listing_metrics', 'off', true);
    return new;
  end if;

  update public.listings
  set favorites_count = greatest(0, favorites_count - 1)
  where id = old.listing_id;
  perform set_config('chopi.allow_listing_metrics', 'off', true);
  return old;
end;
$$;

create or replace function public.bump_listing(listing_uuid uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  perform set_config('chopi.allow_listing_metrics', 'on', true);
  update public.listings
  set bumped_at = now(), last_bumped_at = now()
  where id = listing_uuid
    and seller_id = auth.uid()
    and status = 'active'
    and (last_bumped_at is null or last_bumped_at <= now() - interval '24 hours');
  get diagnostics affected = row_count;
  perform set_config('chopi.allow_listing_metrics', 'off', true);
  return affected > 0;
end;
$$;

create or replace function public.increment_listing_view(listing_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_seller uuid;
begin
  perform set_config('chopi.allow_listing_metrics', 'on', true);
  update public.listings
  set views_count = views_count + 1
  where id = listing_uuid and status = 'active'
  returning seller_id into target_seller;
  perform set_config('chopi.allow_listing_metrics', 'off', true);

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
declare
  target_seller uuid;
begin
  perform set_config('chopi.allow_listing_metrics', 'on', true);
  update public.listings
  set whatsapp_clicks = whatsapp_clicks + 1
  where id = listing_uuid and status = 'active'
  returning seller_id into target_seller;
  perform set_config('chopi.allow_listing_metrics', 'off', true);

  if target_seller is not null then
    insert into public.listing_events(listing_id, seller_id, event_type)
    values (listing_uuid, target_seller, 'whatsapp');
  end if;
end;
$$;

revoke all on function public.sync_favorite_count() from public;
revoke all on function public.protect_listing_metrics() from public;
revoke all on function public.protect_profile_privileges() from public;
revoke all on function public.bump_listing(uuid) from public;
revoke all on function public.increment_listing_view(uuid) from public;
revoke all on function public.increment_whatsapp_click(uuid) from public;
grant execute on function public.bump_listing(uuid) to authenticated;
grant execute on function public.increment_listing_view(uuid) to anon, authenticated;
grant execute on function public.increment_whatsapp_click(uuid) to anon, authenticated;
