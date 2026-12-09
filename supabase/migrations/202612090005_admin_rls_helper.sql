create or replace function public.is_admin()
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
      and profile.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admin read all profiles" on public.profiles;

drop policy if exists "admin update any listing" on public.listings;
create policy "admin update any listing" on public.listings
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admin delete any listing" on public.listings;
create policy "admin delete any listing" on public.listings
for delete to authenticated
using (public.is_admin());

drop policy if exists "admin manage reports" on public.reports;
create policy "admin manage reports" on public.reports
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports
for select to authenticated
using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles" on public.profiles
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Profile roles can only be changed through trusted administration';
  end if;
  if new.is_verified is distinct from old.is_verified
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Only administrators can change seller verification';
  end if;
  return new;
end;
$$;
