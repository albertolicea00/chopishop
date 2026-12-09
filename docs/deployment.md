# Deployment

## Vercel

The Vercel project `chopishop` uses `frontend/` as its root directory. Production is live at `https://chopishop.vercel.app`. Required browser-safe variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Do not add a service-role key to browser variables.

Deploy from the project root after connecting the repository, or use the Vercel project deployment workflow. Verify the production deployment is ready and open the exact production URL before announcing success.

## Supabase

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`). Apply versioned migrations with `supabase db push --remote --yes` after reviewing the dry run. The production database is at migration `202612090008`; use the Supabase Management API query endpoint only when the database pooler is unavailable, then record and verify the matching migration version. Never target `Link X Link`.

Supabase Auth **Site URL** is `https://chopishop.vercel.app`; the allowed redirect URLs include `https://chopishop.vercel.app/auth/callback`. These settings were applied to the hosted project and verified with `supabase config pull --dry-run` (no remote differences). Registration and password recovery use this PKCE callback, which exchanges the one-time code for a session and validates the local destination before redirecting.

Google sign-in uses the same callback. Create a Google OAuth Web client, set its JavaScript origin to `https://chopishop.vercel.app`, and set its authorized redirect URI to `https://kdgwdqkkssltekrrtwhp.supabase.co/auth/v1/callback`. Enable the Google provider in Supabase with that client ID and secret. The app callback is already allowed by Supabase Auth. Google OAuth is not active until those provider credentials are configured.

Without a domain of your own, Google OAuth can be tested in Testing mode with explicitly listed test users. Publishing the consent screen to everyone requires verifying the domains associated with the app; a shared `vercel.app` hostname is not a domain Chopi can verify. Google therefore cannot be offered as a public production login until Chopi has an owned domain. See [Google's OAuth domain policy](https://developers.google.com/identity/verification/authentication-policy-compliance).

The hosted project currently has no custom SMTP provider. Supabase's built-in sender is limited to team-authorized email addresses and 2 messages per hour, and is best-effort rather than production-grade. Before opening registration to the public, configure a transactional SMTP provider, verify the sender domain, and set its credentials and sender address in Supabase Auth. This requires provider-issued credentials; never commit them or put them in `NEXT_PUBLIC_` variables. See the [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).

## Local preview

Run `npm install` and `npm run dev` from `frontend/`. For the release gate, run `npm run typecheck` and `npm run build` from the same directory, then inspect the deployment logs and live site.

