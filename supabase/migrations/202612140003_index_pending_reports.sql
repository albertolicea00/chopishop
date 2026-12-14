create index reports_pending_created_id_idx
  on public.reports(created_at desc, id)
  where status = 'pending';
