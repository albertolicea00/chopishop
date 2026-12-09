create unique index if not exists reports_reporter_target_key
  on public.reports(reporter_id, target_type, target_id);
