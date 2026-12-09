# Deployment

## Vercel

The Vercel project `chopishop` uses `frontend/` as its root directory. Production is live at `https://chopishop.vercel.app`. Required browser-safe variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Do not add a service-role key to browser variables.

Deploy from the project root after connecting the repository, or use the Vercel project deployment workflow. Verify the production deployment is ready and open the exact production URL before announcing success.

## Supabase

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`). Apply versioned migrations with `supabase db push --remote --yes` after reviewing the dry run. The production database is at migration `202612090008`; use the Supabase Management API query endpoint only when the database pooler is unavailable, then record and verify the matching migration version. Never target `Link X Link`.

For email confirmation, set Supabase Auth **Site URL** to `https://chopishop.vercel.app` and add `https://chopishop.vercel.app/auth/callback` to the allowed redirect URLs. Registration sends users to this PKCE callback, which exchanges the one-time code for a session and validates the local destination before redirecting.

## Local preview

Run `npm install` and `npm run dev` from `frontend/`. For the release gate, run `npm run typecheck` and `npm run build` from the same directory, then inspect the deployment logs and live site.

