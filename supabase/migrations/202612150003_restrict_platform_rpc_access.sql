revoke all on function public.is_platform_admin() from anon;
revoke all on function public.get_platform_settings() from anon;
revoke all on function public.get_platform_settings_audit(integer) from anon;
revoke all on function public.update_platform_setting(text, jsonb, text) from anon;
revoke all on function public.enforce_listing_limits() from anon, authenticated;
