# Resend for Supabase Auth

Chopi sends account confirmation and password recovery messages through Supabase Auth. Resend is configured as Supabase's SMTP provider, so the browser apps do not need a Resend SDK or API key.

## Current limitation

Resend requires a verified domain before it can send or receive messages. Its `resend.dev` onboarding sender is for Resend's own test flow and cannot deliver Chopi Auth messages to arbitrary real addresses. Chopi does not yet have a domain with DNS access, so production email delivery cannot be switched to Resend yet. Keep Supabase's built-in sender for team-only testing; it is limited to 2 messages per hour and authorized team addresses.

## One-time setup when a domain is available

1. In Resend, add a sending subdomain such as `auth.example.com` and publish the DNS records Resend provides. Wait until its status is **Verified**.
2. Create a **Sending access** Resend API key, restricted to that verified domain.
3. Create a Supabase personal access token with permission to write Auth configuration.
4. From the repository root, run:

   ```powershell
   pwsh -File ./scripts/configure-resend-supabase.ps1
   ```

5. Enter the exact verified domain and a sender address on it, then paste each credential at its hidden prompt. Confirm the verified-domain status and the production project explicitly. The script patches only the Supabase Auth SMTP, email rate limit, confirmation template, and recovery template settings.

The script uses `smtp.resend.com`, port `465`, username `resend`, and the Resend API key as the SMTP password. It sets the Auth email rate limit to 30 per hour, leaves confirmation required, and does not change the project URL, redirect allowlist, OAuth providers, or other Auth settings. Use a domain-restricted Sending access key rather than a Full access key. The script does not save credentials in the repository, Vercel, or shell history.

After setup, send one signup confirmation and one password recovery email to an address you control. Verify both the links and sender in the inbox, and check Resend's Logs for delivery status. Do not test by disabling email confirmation in production.

## References

- [Resend: add and verify a domain](https://resend.com/docs/add-a-domain)
- [Resend SMTP service](https://resend.com/features/smtp-service)
- [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- [Supabase update Auth configuration API](https://supabase.com/docs/reference/api/v1-update-auth-service-config)
