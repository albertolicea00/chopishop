# Chopi Shop

> **Compra y vende en Cuba.** Descubre tiendas locales, encuentra ofertas por provincia y contacta directamente con vendedores.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%7C%20Auth%20%7C%20Storage-3ECF8E?logo=supabase)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?logo=vercel)](https://vercel.com/)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)](#progressive-web-app)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./LICENSE)

---

## ⚠️ Current status and production readiness

Chopi is a deployed marketplace MVP backed by Supabase Auth, PostgreSQL, Row Level Security, and Storage. The web apps support discovery, seller storefronts, listing management, favorites, follows, reviews, and moderation. Browser-local mock data remains only as an isolated fixture for UI experiments; production routes use Supabase. The buyer, seller, and control apps are live at the three free Vercel project URLs documented below.

The production database is up to date through migration `202612150002`, and all three web apps build successfully. The control-app code includes a restricted developer settings area for audited listing limits. Public registration still needs a transactional SMTP provider configured in Supabase Auth; Google sign-in also needs provider credentials. Add operational monitoring and review abuse controls before scaling public traffic. Payments are arranged directly between buyers and sellers; Chopi does not process them.

---

## ✨ What is Chopi?

Chopi is a low-data-first, mobile-first progressive web app for buying and selling through personal and shop profiles in Cuba. It combines social discovery—following local sellers, reputation and offers—with an organized product catalog.

The interface is designed for constrained mobile connections: compact cards, compressed WebP media, lazy-loaded thumbnails, a global data-saver control, and a cacheable offline shell.

## 🚀 Features

| Area | Current experience |
| --- | --- |
| Discovery feed | Search, province, category, currency, condition, followed sellers and delivery filters |
| Listing details | Seller profile, price, condition, delivery, WebP gallery and direct WhatsApp/phone/Telegram links |
| Storefronts | Active and sold listings, in-store search, grid/list view, follows and reviews; seeded sellers have separate display-only profiles |
| Seller tools | KPI dashboard, inventory status, price/stock editing, bump cooldown, listing composer and store settings |
| Image handling | Client-side WebP thumbnail and full-size variants with previews |
| Moderation | Supabase-backed report queue, listing pause action, seller verification and category management with RLS |
| Launch content | Admin JSON importer for temporary listings with display-only seller profiles and stable source references |
| PWA | Install manifest, SVG icon, service worker and offline fallback page |
| Localization | Spanish product copy and Cuba's 16 provinces with municipality choices |
| Backend | Supabase PostgreSQL schema, RLS policies, triggers, Storage bucket and starter categories |

Temporary launch content uses `listings.is_seeded` and display-only rows in `imported_sellers`. It does not create Auth users; see [seeded listing workflow](./docs/seeded-listings.md) for import and cleanup guidance.

## 🧰 Technology

- **Web:** Three Next.js App Router projects (`store`, `admin`, `control`) in one npm monorepo, sharing UI and domain code
- **Backend:** Supabase Auth, PostgreSQL, Row Level Security and Storage
- **Hosting:** Vercel
- **Shared domain data:** TypeScript constants and listing schemas in `shared/`

## ☁️ Deployment

The three Vercel projects use `store/web`, `admin/web`, and `control/web` as their roots. Vercel deploys connected commits pushed to `main`; local commits do not deploy. See the [Deployment guide](./docs/deployment.md) for project URLs and environment settings. The public source repository is [albertolicea00/chopishop](https://github.com/albertolicea00/chopishop).

See [Deployment guide](./docs/deployment.md) for the release process and environment setup.

## 📲 Progressive Web App

The storefront manifest, install icon, service worker and offline page live in `store/web/public/`. The worker caches the static shell and brand assets, then falls back to an offline page when navigation cannot reach the network. Listings and account state are fetched from Supabase and are not available offline. A Capacitor Android/iOS shell lives in `store/mobile/`; see [mobile wrapper notes](./store/docs/mobile.md) before building or submitting it.

On mobile, use the browser's **Install app** or **Add to Home Screen** action. A service worker cache is not a replacement for server-backed offline data synchronization.

## 📚 Documentation

| File | Contents |
| --- | --- |
| [`AGENTS.md`](./AGENTS.md) | Monorepo language, naming, security and engineering rules |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Local setup and contribution workflow |
| [`docs/architecture.md`](./docs/architecture.md) | Repository layout, runtime architecture, data flow and trust boundaries |
| [`docs/database.md`](./docs/database.md) | Tables, RLS, triggers, Storage and migrations |
| [`docs/frontend.md`](./docs/frontend.md) | Routes, UI conventions and local development |
| [`docs/mock-data.md`](./docs/mock-data.md) | Demo local-storage keys and production replacement boundary |
| [`docs/seeded-listings.md`](./docs/seeded-listings.md) | Temporary launch content import and cleanup workflow |
| [`docs/deployment.md`](./docs/deployment.md) | Vercel and Supabase deployment setup |
| [`docs/README.md`](./docs/README.md) | Documentation index |

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, local development, Supabase configuration, and contribution guidelines.

## 📄 License

Chopi is licensed under the **Apache License 2.0**, matching the `linkXlink` reference repository. See [LICENSE](./LICENSE).

