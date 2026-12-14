create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') <> 'service_role' then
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
