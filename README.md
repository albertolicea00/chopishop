# Chopi

> **Compra y vende en Cuba.** Descubre tiendas locales, encuentra ofertas por provincia y contacta directamente con vendedores.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%7C%20Auth%20%7C%20Storage-3ECF8E?logo=supabase)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?logo=vercel)](https://vercel.com/)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)](#progressive-web-app)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./LICENSE)

---

## ⚠️ Current status and production readiness

Chopi is an active marketplace prototype. The web experience includes a mobile-first discovery feed, storefronts, listing creation and seller/admin dashboards. Current account, listing and moderation interactions use browser-local mock data. These interactions are useful for UI review, but they are **not shared between devices and do not provide production authentication or authorization**.

The Supabase project and initial schema are provisioned. Before relying on this as a live marketplace, connect the UI to Supabase Auth, Storage and database queries, enforce all roles with server-side checks and RLS, and replace local demo state with persistent repositories. Do not use the mock login or browser-side admin screen to protect real data.

---

## ✨ What is Chopi?

Chopi is a low-data-first, mobile-first progressive web app for buying and selling through personal and shop profiles in Cuba. It combines social discovery—following local sellers, reputation and offers—with an organized product catalog.

The interface is designed for constrained mobile connections: compact cards, compressed WebP media, lazy-loaded thumbnails, a global data-saver control, and a cacheable offline shell.

## 🚀 Features

| Area | Current experience |
| --- | --- |
| Discovery feed | Search, province, category, currency, condition, following and delivery filters |
| Listing details | Seller profile, price, condition, delivery, WebP gallery and direct WhatsApp/phone/Telegram links |
| Storefronts | Active and sold listings, in-store search, grid/list view, local follows and reviews |
| Seller tools | KPI dashboard, inventory status, price/stock editing, bump cooldown, listing composer and store settings |
| Image handling | Client-side WebP thumbnail and full-size variants with previews |
| Moderation UI | Local demo report queue, listing pause action and verification controls |
| PWA | Install manifest, SVG icon, service worker and offline fallback page |
| Localization | Spanish product copy and Cuba's 16 provinces with municipality choices |
| Backend foundation | Supabase PostgreSQL schema, RLS policies, triggers, Storage bucket and starter categories |

## 🧰 Technology

- **Web:** Next.js App Router, React, TypeScript, responsive CSS
- **Backend:** Supabase Auth, PostgreSQL, Row Level Security and Storage
- **Hosting:** Vercel
- **Shared domain data:** TypeScript constants and listing schemas in `shared/`

## 🗂️ Repository layout

```text
chopishop/
├── AGENTS.md                 # Repository-wide engineering and language rules
├── assets/branding/          # Source Chopi SVG brand assets
├── docs/                     # Architecture, database, frontend and deployment guides
├── frontend/
│   ├── public/               # PWA files and public branding assets
│   └── src/
│       ├── app/              # Feed, listing, profile, auth and dashboard routes
│       ├── components/       # Shared navigation and UI
│       ├── hooks/            # Browser image compression
│       └── lib/              # Mock repository and formatters
├── shared/
│   ├── constants/            # Cuba locations and currencies
│   └── schemas/              # Listing contracts and validation
└── supabase/
    ├── migrations/           # Versioned PostgreSQL schema changes
    ├── seed.sql              # Local starter category data
    └── config.toml            # Portable Supabase CLI configuration
```

## 🏁 Quick start

Requirements: Node.js 20 or newer, npm, and optionally the Supabase CLI.

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

Useful checks from `frontend/`:

```bash
npm run typecheck
npm run build
```

## 🔐 Supabase setup

The hosted project is **Chopi Shop**, project ref `kdgwdqkkssltekrrtwhp`, region `us-east-1`. The repository is linked to this project. Do not link this workspace to the unrelated `Link X Link` Supabase project.

Configure browser-safe environment variables in `frontend/.env.local` for local work:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://kdgwdqkkssltekrrtwhp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
```

Apply reviewed migrations with:

```bash
supabase db push --remote --dry-run
supabase db push --remote
```

Never expose a Supabase service-role or secret key through a `NEXT_PUBLIC_` variable or frontend bundle. See [Database guide](./docs/database.md) for schema and policy details.

## ☁️ Deployment

The Vercel project `chopishop` is rooted at `frontend/` and is live at [chopishop.vercel.app](https://chopishop.vercel.app). Its public Supabase URL and publishable key variables are configured in Vercel. The public source repository is [albertolicea00/chopishop](https://github.com/albertolicea00/chopishop).

See [Deployment guide](./docs/deployment.md) for the release process and environment setup.

## 📲 Progressive Web App

The manifest, install icon, service worker and offline page live in `frontend/public/`. The worker caches the app shell and brand assets on first visit and falls back to an offline page when navigation cannot reach the network. Product data and demo user state remain local to the current browser.

On mobile, use the browser's **Install app** or **Add to Home Screen** action. A service worker cache is not a replacement for server-backed offline data synchronization.

## 📚 Documentation

| File | Contents |
| --- | --- |
| [`AGENTS.md`](./AGENTS.md) | Monorepo language, naming, security and engineering rules |
| [`docs/architecture.md`](./docs/architecture.md) | Runtime architecture and trust boundaries |
| [`docs/database.md`](./docs/database.md) | Tables, RLS, triggers, Storage and migrations |
| [`docs/frontend.md`](./docs/frontend.md) | Routes, UI conventions and local development |
| [`docs/mock-data.md`](./docs/mock-data.md) | Demo local-storage keys and production replacement boundary |
| [`docs/deployment.md`](./docs/deployment.md) | Vercel and Supabase deployment setup |
| [`docs/README.md`](./docs/README.md) | Documentation index |

## 🤝 Contributing

Contributions are welcome. Keep code identifiers and technical comments in English, keep user-facing copy in Spanish, add schema changes as new migrations, and update the relevant documentation. Use Conventional Commits such as `feat:`, `fix:`, `docs:`, `build:`, and `chore:`. Never commit credentials or service-role keys.

## 📄 License

Chopi is licensed under the **Apache License 2.0**, matching the `linkXlink` reference repository. See [LICENSE](./LICENSE).

