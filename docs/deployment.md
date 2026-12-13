# Deployment

## Vercel projects

The repository contains three independent Next.js apps and one shared UI workspace. Configure three Vercel projects from the same Git repository:

| Vercel project | Root Directory | Free project URL | Purpose |
| --- | --- | --- | --- |
| `chopishop` | `store/web` | `https://chopishop.vercel.app` | Buyer marketplace and public storefronts |
| `chopishop-admin` | `admin/web` | `https://chopishop-admin.vercel.app` | Seller listing and store management |
| `chopishop-console` | `control/web` | `https://chopishop-console.vercel.app` | Chopi shop operations and moderation |

The existing `chopishop` Vercel project still points at the old `frontend/` directory. Change its Root Directory to `store/web` before the next deployment, then create the other two Vercel projects with the roots above. For all three projects, enable **Include source files outside of the Root Directory** so the npm workspace can access `shared/ui`. Use the repository-root `package-lock.json` and npm workspace install. These dashboard settings have not been changed and no project has been deployed by this repository change.

The free `vercel.app` hostname does not give Chopi DNS control to create nested hosts such as `admin.chopishop.vercel.app`. The project-specific free URLs above work without buying a domain. If Chopi later owns a domain, each Vercel project can be assigned a subdomain. Vercel can also route paths to multiple projects through a separate proxy project and rewrites, but that is not set up now. See [Vercel monorepos](https://vercel.com/docs/monorepos), [monorepo FAQ](https://vercel.com/docs/monorepos/monorepo-faq), and [custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

All three projects need the same browser-safe Supabase variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Set the public app URL variables in each project so cross-app links use the active deployment URLs:

- Store: `NEXT_PUBLIC_STORE_URL=https://chopishop.vercel.app`
- Seller workspace: `NEXT_PUBLIC_ADMIN_URL=https://chopishop-admin.vercel.app`
- Control app: `NEXT_PUBLIC_CONTROL_URL=https://chopishop-console.vercel.app`

Do not add a Supabase service-role key to browser variables.

## Supabase Auth and OAuth

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`) in `us-east-1`. Apply versioned migrations only after reviewing the dry run. The production database is at migration `202612090008`; never target `Link X Link`.

Keep Supabase Auth **Site URL** at `https://chopishop.vercel.app`. Add these callback URLs to the Auth redirect allowlist:

- `https://chopishop.vercel.app/auth/callback`
- `https://chopishop-admin.vercel.app/auth/callback`
- `https://chopishop-console.vercel.app/auth/callback`

Each project uses a separate browser origin and Supabase session cookie, so users authenticate separately in each app. Google sign-in uses each app's local callback; configure the Google OAuth Web client with all three JavaScript origins and keep the Supabase callback URI `https://kdgwdqkkssltekrrtwhp.supabase.co/auth/v1/callback`. The Google provider is not active until its client credentials are configured in Supabase.

Without a domain of your own, Google OAuth can be tested in Testing mode with explicitly listed test users. Publishing the consent screen to everyone requires verifying an owned domain; a shared `vercel.app` hostname is not a domain Chopi can verify. See [Google's OAuth domain policy](https://developers.google.com/identity/verification/authentication-policy-compliance).

The hosted project currently has no custom SMTP provider. Supabase's built-in sender is limited to team-authorized email addresses and 2 messages per hour, and is best-effort. Before opening registration to the public, configure a transactional SMTP provider, verify the sender domain, and set its credentials and sender address in Supabase Auth. Keep provider-issued credentials out of source control and `NEXT_PUBLIC_` variables. See the [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).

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
