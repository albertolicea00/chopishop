alter table public.listings add column if not exists last_bumped_at timestamptz;

create or replace function public.bump_listing(listing_uuid uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare affected integer;
begin
  update public.listings
  set bumped_at = now(), last_bumped_at = now()
  where id = listing_uuid
    and seller_id = auth.uid()
    and status = 'active'
    and (last_bumped_at is null or last_bumped_at <= now() - interval '24 hours');
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

create or replace function public.sync_favorite_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.listings set favorites_count = favorites_count + 1 where id = new.listing_id;
    return new;
  end if;
  update public.listings set favorites_count = greatest(0, favorites_count - 1) where id = old.listing_id;
  return old;
end;
$$;
create trigger favorite_count after insert or delete on public.favorites for each row execute function public.sync_favorite_count();

create policy "admin read all profiles" on public.profiles for select to authenticated
using (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'));
create policy "admin update any listing" on public.listings for update to authenticated
using (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'))
with check (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'));
create policy "admin delete any listing" on public.listings for delete to authenticated
using (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'));
create policy "admin manage reports" on public.reports for all to authenticated
using (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'))
with check (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'));

revoke all on function public.bump_listing(uuid) from public;
grant execute on function public.bump_listing(uuid) to authenticated;
