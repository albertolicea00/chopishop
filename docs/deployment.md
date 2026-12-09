# Deployment

## Vercel

The intended Vercel project is `chopishop`, with `frontend/` as its root directory and `chopishop.vercel.app` as the production domain. Required browser-safe variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Do not add a service-role key to browser variables.

Deploy from the project root after connecting the repository, or use the Vercel project deployment workflow. Verify the production deployment is ready and open the exact production URL before announcing success.

## Supabase

The hosted project is `chopishop` (`kdgwdqkkssltekrrtwhp`). Apply versioned migrations with `supabase db push --remote --yes` after reviewing the dry run. The initial schema has been pushed to this project. Never target `Link X Link`.

## Local preview

Run `npm install` and `npm run dev` from `frontend/`. For the release gate, run `npm run typecheck` and `npm run build` from the same directory, then inspect the deployment logs and live site.
