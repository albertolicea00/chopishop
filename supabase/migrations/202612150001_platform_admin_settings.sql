alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin', 'platform_admin'));

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Profile roles can only be changed through trusted administration';
  end if;

  if new.is_verified is distinct from old.is_verified
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Only administrators can change seller verification';
  end if;

  if (new.rating_avg is distinct from old.rating_avg
      or new.reviews_count is distinct from old.reviews_count
      or new.followers_count is distinct from old.followers_count)
     and coalesce(auth.role(), '') <> 'service_role'
     and pg_trigger_depth() <= 1
     and not public.is_admin() then
    raise exception 'Seller reputation metrics are managed by Chopi';
  end if;

  return new;
end;
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles profile
    where profile.id = (select auth.uid())
      and profile.role = 'platform_admin'
  );
$$;

revoke all on function public.is_platform_admin() from public;
grant execute on function public.is_platform_admin() to authenticated;

create table public.platform_settings (
  setting_key text primary key,
  value jsonb not null,
  description text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

create table public.platform_settings_audit (
  id bigint generated always as identity primary key,
  setting_key text not null,
  old_value jsonb not null,
  new_value jsonb not null,
  reason text not null,
  changed_at timestamptz not null default now(),
  changed_by uuid references public.profiles(id) on delete set null
);

create index platform_settings_audit_key_changed_at_idx
  on public.platform_settings_audit (setting_key, changed_at desc);

alter table public.platform_settings enable row level security;
alter table public.platform_settings_audit enable row level security;
revoke all on table public.platform_settings from anon, authenticated;
revoke all on table public.platform_settings_audit from anon, authenticated;

insert into public.platform_settings (setting_key, value, description)
values (
  'listing_limits',
  '{"max_creates_per_day": null, "max_active_listings": null}'::jsonb,
  'Límites opcionales de publicaciones por vendedor. Los valores null significan sin límite.'
)
on conflict (setting_key) do nothing;

create or replace function public.get_platform_settings()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_object_agg(
      setting.setting_key,
      jsonb_build_object(
        'value', setting.value,
        'description', setting.description,
        'updated_at', setting.updated_at,
        'updated_by', setting.updated_by
      )
    )
    from public.platform_settings setting
  ), '{}'::jsonb);
end;
$$;

revoke all on function public.get_platform_settings() from public;
grant execute on function public.get_platform_settings() to authenticated;

create or replace function public.get_platform_settings_audit(p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(entry.audit_row order by entry.changed_at desc)
    from (
      select jsonb_build_object(
        'id', audit.id,
        'setting_key', audit.setting_key,
        'old_value', audit.old_value,
        'new_value', audit.new_value,
        'reason', audit.reason,
        'changed_at', audit.changed_at,
        'actor_name', profile.display_name
      ) as audit_row,
      audit.changed_at
      from public.platform_settings_audit audit
      left join public.profiles profile on profile.id = audit.changed_by
      order by audit.changed_at desc
      limit greatest(1, least(coalesce(p_limit, 50), 100))
    ) entry
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.get_platform_settings_audit(integer) from public;
grant execute on function public.get_platform_settings_audit(integer) to authenticated;

create or replace function public.update_platform_setting(
  p_setting_key text,
  p_setting_value jsonb,
  p_change_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  old_setting_value jsonb;
  normalized_value jsonb;
  daily_limit numeric;
  active_limit numeric;
  property_type text;
begin
  if actor_id is null or not public.is_platform_admin() then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  if p_setting_key <> 'listing_limits' then
    raise exception 'unsupported_platform_setting' using errcode = '22023';
  end if;

  if p_setting_value is null
     or jsonb_typeof(p_setting_value) is distinct from 'object'
     or not (p_setting_value ? 'max_creates_per_day')
     or not (p_setting_value ? 'max_active_listings')
     or (select count(*) from jsonb_object_keys(p_setting_value)) <> 2 then
    raise exception 'invalid_listing_limits_shape' using errcode = '22023';
  end if;

  property_type := jsonb_typeof(p_setting_value->'max_creates_per_day');
  if property_type not in ('number', 'null') then
    raise exception 'daily_listing_limit_must_be_integer_or_null' using errcode = '22023';
  end if;
  if property_type = 'number' then
    daily_limit := (p_setting_value->>'max_creates_per_day')::numeric;
    if daily_limit < 0 or daily_limit > 10000 or daily_limit <> trunc(daily_limit) then
      raise exception 'daily_listing_limit_out_of_range' using errcode = '22023';
    end if;
  end if;

  property_type := jsonb_typeof(p_setting_value->'max_active_listings');
  if property_type not in ('number', 'null') then
    raise exception 'active_listing_limit_must_be_integer_or_null' using errcode = '22023';
  end if;
  if property_type = 'number' then
    active_limit := (p_setting_value->>'max_active_listings')::numeric;
    if active_limit < 0 or active_limit > 10000 or active_limit <> trunc(active_limit) then
      raise exception 'active_listing_limit_out_of_range' using errcode = '22023';
    end if;
  end if;

  normalized_value := jsonb_build_object(
    'max_creates_per_day', daily_limit,
    'max_active_listings', active_limit
  );

  select setting.value into old_setting_value
  from public.platform_settings setting
  where setting.setting_key = p_setting_key
  for update;

  if not found then
    raise exception 'platform_setting_not_found' using errcode = '22023';
  end if;

  if p_change_reason is null or length(trim(p_change_reason)) not between 5 and 500 then
    raise exception 'change_reason_must_be_5_to_500_characters' using errcode = '22023';
  end if;

  update public.platform_settings
  set value = normalized_value,
      updated_at = now(),
      updated_by = actor_id
  where setting_key = p_setting_key;

  insert into public.platform_settings_audit (
    setting_key,
    old_value,
    new_value,
    reason,
    changed_by
  ) values (
    p_setting_key,
    old_setting_value,
    normalized_value,
    trim(p_change_reason),
    actor_id
  );
end;
$$;

revoke all on function public.update_platform_setting(text, jsonb, text) from public;
grant execute on function public.update_platform_setting(text, jsonb, text) to authenticated;

create table public.listing_creation_events (
  id bigint generated always as identity primary key,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index listing_creation_events_seller_created_at_idx
  on public.listing_creation_events (seller_id, created_at desc);

alter table public.listing_creation_events enable row level security;
revoke all on table public.listing_creation_events from anon, authenticated;

create or replace function public.enforce_listing_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  limits jsonb;
  daily_limit integer;
  active_limit integer;
  daily_count bigint;
  active_count bigint;
  cuba_day_start timestamptz;
begin
  if new.seller_id is null or new.is_seeded then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and not (old.status is distinct from 'active' and new.status = 'active') then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.seller_id::text, 20261215));

  select setting.value into limits
  from public.platform_settings setting
  where setting.setting_key = 'listing_limits';

  if not found then
    return new;
  end if;

  daily_limit := nullif(limits->>'max_creates_per_day', '')::integer;
  active_limit := nullif(limits->>'max_active_listings', '')::integer;

  if daily_limit is null and active_limit is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if daily_limit is not null then
      cuba_day_start := date_trunc('day', now() at time zone 'America/Havana') at time zone 'America/Havana';
      delete from public.listing_creation_events creation_event
      where creation_event.seller_id = new.seller_id
        and creation_event.created_at < cuba_day_start;

      select count(*) into daily_count
      from public.listing_creation_events creation_event
      where creation_event.seller_id = new.seller_id
        and creation_event.created_at >= cuba_day_start;

      if daily_count >= daily_limit then
        raise exception 'listing_daily_limit_reached' using errcode = 'P0001';
      end if;
    end if;

    if new.status = 'active' and active_limit is not null then
      select count(*) into active_count
      from public.listings listing
      where listing.seller_id = new.seller_id
        and listing.status = 'active';

      if active_count >= active_limit then
        raise exception 'listing_active_limit_reached' using errcode = 'P0001';
      end if;
    end if;

    if daily_limit is not null then
      insert into public.listing_creation_events (seller_id) values (new.seller_id);
    end if;
  elsif new.status = 'active' and active_limit is not null then
    select count(*) into active_count
    from public.listings listing
    where listing.seller_id = new.seller_id
      and listing.status = 'active'
      and listing.id <> new.id;

    if active_count >= active_limit then
      raise exception 'listing_active_limit_reached' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_listing_limits() from public;

create trigger enforce_listing_limits_before_write
before insert or update of status on public.listings
for each row execute function public.enforce_listing_limits();
