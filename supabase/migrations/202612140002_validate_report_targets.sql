drop policy if exists reports_add on public.reports;

create policy reports_add on public.reports
for insert to authenticated
with check (
  auth.uid() = reporter_id
  and (
    (
      target_type = 'listing'
      and exists (
        select 1
        from public.listings listing
        where listing.id = reports.target_id
          and listing.status in ('active', 'sold')
      )
    )
    or (
      target_type = 'profile'
      and exists (
        select 1
        from public.profiles profile
        where profile.id = reports.target_id
      )
    )
  )
);
