# Deployment

## Vercel

The Vercel project `chopishop` uses `frontend/` as its root directory. Production is live at `https://chopishop.vercel.app`. Required browser-safe variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Do not add a service-role key to browser variables.

Deploy from the project root after connecting the repository, or use the Vercel project deployment workflow. Verify the production deployment is ready and open the exact production URL before announcing success.

### Planned host layout

Keep one Next.js codebase and the current Vercel deployment for now. The intended host roles are:

- `chopishop.vercel.app`: public marketplace for buyers.
- `seller.chopishop.vercel.app`: public seller storefront entry point, resolved to a seller's page.
- `admin.chopishop.vercel.app`: seller workspace for managing listings and shop details.
- `control.chopishop.vercel.app`: Chopi shop operations and configuration; this is not a global platform super-admin.

These hosts are a future routing plan only. Do not create separate apps, deploy extra projects, or change the current routes until that work is requested. The current free `vercel.app` project URL does not give Chopi DNS control over nested names such as `seller.chopishop.vercel.app`; Vercel-generated free URLs are assigned per project. For now, keep the experiences on paths in the existing app. Exact subdomains require a domain Chopi controls, after which they can be attached to the existing Vercel project and routed to the right experience. See Vercel's [domain setup guide](https://vercel.com/docs/domains/working-with-domains/add-a-domain) and [domain overview](https://vercel.com/docs/domains/working-with-domains).

## Supabase

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`). Apply versioned migrations with `supabase db push --remote --yes` after reviewing the dry run. The production database is at migration `202612090008`; use the Supabase Management API query endpoint only when the database pooler is unavailable, then record and verify the matching migration version. Never target `Link X Link`.

Supabase Auth **Site URL** is `https://chopishop.vercel.app`; the allowed redirect URLs include `https://chopishop.vercel.app/auth/callback`. These settings were applied to the hosted project and verified with `supabase config pull --dry-run` (no remote differences). Registration and password recovery use this PKCE callback, which exchanges the one-time code for a session and validates the local destination before redirecting.

Google sign-in uses the same callback. Create a Google OAuth Web client, set its JavaScript origin to `https://chopishop.vercel.app`, and set its authorized redirect URI to `https://kdgwdqkkssltekrrtwhp.supabase.co/auth/v1/callback`. Enable the Google provider in Supabase with that client ID and secret. The app callback is already allowed by Supabase Auth. Google OAuth is not active until those provider credentials are configured.

Without a domain of your own, Google OAuth can be tested in Testing mode with explicitly listed test users. Publishing the consent screen to everyone requires verifying the domains associated with the app; a shared `vercel.app` hostname is not a domain Chopi can verify. Google therefore cannot be offered as a public production login until Chopi has an owned domain. See [Google's OAuth domain policy](https://developers.google.com/identity/verification/authentication-policy-compliance).

The hosted project currently has no custom SMTP provider. Supabase's built-in sender is limited to team-authorized email addresses and 2 messages per hour, and is best-effort rather than production-grade. Before opening registration to the public, configure a transactional SMTP provider, verify the sender domain, and set its credentials and sender address in Supabase Auth. This requires provider-issued credentials; never commit them or put them in `NEXT_PUBLIC_` variables. See the [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).

## Local preview

Run `npm install` and `npm run dev` from `frontend/`. For the release gate, run `npm run typecheck` and `npm run build` from the same directory, then inspect the deployment logs and live site.

