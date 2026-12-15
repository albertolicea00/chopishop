# Deployment

## Vercel projects

The repository contains three independent Next.js apps and one shared UI workspace. These three Vercel projects are connected to the same Git repository:

| Vercel project | Root Directory | Free project URL | Purpose |
| --- | --- | --- | --- |
| `chopishop` | `store/web` | `https://chopishop.vercel.app` | Buyer marketplace and public storefronts |
| `chopishop-admin` | `admin/web` | `https://chopishop-admin.vercel.app` | Seller listing and store management |
| `chopishop-console` | `control/web` | `https://chopishop-console.vercel.app` | Shop operations, moderation, and restricted platform settings |

Configure each project with its listed Root Directory, allow source files outside that directory so the app can compile `shared/ui`, and use the root npm workspace lockfile. Use Node.js 26 and build with `npm install` / `npm run build`. The project-specific `vercel.app` URL becomes active after that project has its first production deployment.

Vercel's Git integration deploys pushes to the connected `main` branch; a local commit alone does not deploy. Vercel's monorepo detection skips apps unaffected by a change when npm workspace dependencies are declared. A change to `shared/ui` is a dependency of all three apps and should rebuild all three. No GitHub Actions workflow is needed. See [Vercel monorepo deployment behavior](https://vercel.com/docs/monorepos).

The three production projects were built from the repository root with `vercel deploy --project <project-name> --prod --yes`; this includes the root lockfile and shared workspace files. On 2026-12-15 all three builds completed successfully and their project URLs returned HTTP 200. A CLI deployment does not push the local Git commit or change the Git integration branch.

The free `vercel.app` hostname does not give Chopi DNS control to create nested hosts such as `admin.chopishop.vercel.app`. The project-specific free URLs above work without buying a domain. If Chopi later owns a domain, each Vercel project can be assigned a subdomain. Vercel can also route paths to multiple projects through a separate proxy project and rewrites, but that is not set up now. See [Vercel monorepos](https://vercel.com/docs/monorepos), [monorepo FAQ](https://vercel.com/docs/monorepos/monorepo-faq), and [custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

All three projects have the same browser-safe Supabase variables set for Production, Preview, and Development:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Cross-app URL constants default to the project URLs listed above. Set these optional public environment variables only when overriding those defaults:

- Store: `NEXT_PUBLIC_STORE_URL=https://chopishop.vercel.app`
- Seller workspace: `NEXT_PUBLIC_ADMIN_URL=https://chopishop-admin.vercel.app`
- Control app: `NEXT_PUBLIC_CONTROL_URL=https://chopishop-console.vercel.app`

Do not add a Supabase service-role key to browser variables.

## Supabase Auth and OAuth

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`) in `us-east-1`. Apply versioned migrations only after reviewing the dry run. As verified on 2026-12-15, production is up to date through migration `202612150003`; never target `Link X Link`.

Check the target and pending migrations with read-only commands first:

```bash
supabase migration list --remote
supabase db push --dry-run --remote
```

After reviewing the SQL and dry-run output, apply the migrations with `supabase db push --remote`, then confirm that the remote migration list is up to date. Keep the target on `chopishop` (`kdgwdqkkssltekrrtwhp`).

Keep Supabase Auth **Site URL** at `https://chopishop.vercel.app`. The hosted project's Auth redirect allowlist now includes:

- `https://chopishop.vercel.app/auth/callback`
- `https://chopishop-admin.vercel.app/auth/callback`
- `https://chopishop-console.vercel.app/auth/callback`

Each project uses a separate browser origin and Supabase session cookie, so users authenticate separately in each app. Google sign-in uses each app's local callback; configure the Google OAuth Web client with all three JavaScript origins and keep the Supabase callback URI `https://kdgwdqkkssltekrrtwhp.supabase.co/auth/v1/callback`. The Google provider is not active until its client credentials are configured in Supabase.

Without a domain of your own, Google OAuth can be tested in Testing mode with explicitly listed test users. Publishing the consent screen to everyone requires verifying an owned domain; a shared `vercel.app` hostname is not a domain Chopi can verify. See [Google's OAuth domain policy](https://developers.google.com/identity/verification/authentication-policy-compliance).

As last checked on 2026-12-14, the hosted project had no custom SMTP provider. Supabase's built-in sender is limited to team-authorized email addresses and 2 messages per hour, and is best-effort. Before opening registration to the public, configure a transactional SMTP provider, verify the sender domain, and set its credentials and sender address in Supabase Auth. Keep provider-issued credentials out of source control and `NEXT_PUBLIC_` variables. See the [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp). SMTP provider credentials are external setup; do not substitute secrets in source or Vercel browser variables.

Chopi's Resend SMTP configuration and Spanish confirmation/recovery templates are documented in [Resend Auth email setup](resend-auth.md). The setup script validates that Resend marks the exact sending domain as verified before it changes production Auth configuration.

## Local development and validation

Install dependencies from the repository root, then run a project:

```bash
npm install
npm run dev:store
npm run dev:admin
npm run dev:control
```

The apps use ports 3000, 3001, and 3002. Copy `.env.example` to each app's directory as `.env.local` and fill in the Supabase values and app URLs. Run validation from the repository root:

```bash
npm run typecheck
npm run build
```

Before announcing a deployment, inspect the deployment logs and open the exact deployed URL.
