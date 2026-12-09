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
     and not exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin') then
    raise exception 'Only administrators can change seller verification';
  end if;
  return new;
end;
$$;

create policy "admin update profiles" on public.profiles for update to authenticated
using (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'))
with check (exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.role = 'admin'));
