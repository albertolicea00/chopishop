# Architecture

Chopi is a mobile-first marketplace for Cuba. The repository separates the Next.js web application, reusable TypeScript domain data, Supabase SQL, and reserved API/mobile packages.

## Runtime

- `frontend/` runs Next.js App Router with React and TypeScript.
- `shared/` owns location data and domain types reused across packages.
- Supabase provides PostgreSQL, Auth, and Storage. The hosted project ref is `kdgwdqkkssltekrrtwhp` in `us-east-1`.
- Vercel hosts the Next.js app from the `frontend/` root directory in project `chopishop`.

## Data flow

The current UI uses a browser local-storage repository for demonstration. Components read and write through `frontend/src/lib/mock-data.ts`. The intended production boundary is a repository/service layer that can replace this adapter with Supabase queries without changing presentation components.

## Security boundaries

Browser state is not trusted and provides no authentication or authorization. Production writes must be authenticated and protected by RLS. Service-role credentials must remain in trusted server or deployment configuration and must never be exposed through `NEXT_PUBLIC_` variables.
