# Deployment

How to run, configure, and ship **GAME PLAY**.

## Prerequisites

- **Node.js** + **npm** ([nvm](https://github.com/nvm-sh/nvm) recommended)
- **PostgreSQL** (local pgAdmin or hosted), database name typically `Gameplay` / `GamePlay`
- GitHub access to the project repo
- Optional: Google Places API key for live reviews

## Local setup

```sh
git clone <this-repository-url>
cd Game-Play-main   # or your local folder name
npm i
cp .env.example .env
# Edit .env — set DATABASE_URL and secrets
```

### Database

1. Create the Postgres database in pgAdmin.
2. Run **`db/postgres/schema.sql`** in the Query Tool (full script).
3. Optional: **`db/postgres/google_reviews.sql`** for reviews cache (also created by app code when needed).
4. Check connectivity:

```sh
node scripts/check-db.mjs
```

### Environment variables

Copy from `.env.example`:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres URL, e.g. `postgresql://postgres:PASSWORD@127.0.0.1:5432/Gameplay` |
| `ADMIN_EMAIL` | First admin email if `admins` is empty |
| `ADMIN_PASSWORD` | First admin password |
| `ADMIN_SESSION_SECRET` | HMAC secret for admin cookie |
| `GOOGLE_PLACES_API_KEY` | Server-only Places API (reviews ~30 min cache) |
| `GOOGLE_PLACE_ID` | Optional; blank = auto-search for GAME PLAY Bahria |

If `DATABASE_URL` is unset, `src/lib/db.ts` falls back to a local default URL — prefer an explicit `.env` for real work.

### Dev server

```sh
npm run dev
```

Vite starts via `@lovable.dev/vite-tanstack-config` (port/host may be chosen by the sandbox). Open the printed Local URL (often `http://localhost:8080/`).

Useful checks:

- Storefront: `/`
- Cart: `/cart`
- Admin: `/admin` (sign in with bootstrap credentials)
- API: `GET /api/health` → `{ ok: true, database: "postgres" }`

### Scripts (Node)

```sh
# Shopify catalog import (needs DATABASE_URL)
node scripts/import-shopify-products.mjs --csv path/to/products.csv
node scripts/import-shopify-products.mjs --csv path/to/products.csv --dry-run
node scripts/check-shopify-import.mjs
node scripts/inspect-shopify-csv.mjs --csv path/to/products.csv
```

Imported images land under `public/uploads/shopify/` (gitignored).

### Build & quality

```sh
npm run build        # production Vite / Nitro build
npm run build:dev    # development-mode build
npm run preview      # preview production build
npm run lint
npm test             # vitest run
```

Build uses TanStack Start + Nitro; Lovable’s Vite config defaults the Nitro target toward **Cloudflare**. Output under `.nitro` / build dirs is gitignored.

## Hosting (Lovable + GitHub)

This repo is connected to **[Lovable](https://lovable.dev)**.

- Push to the connected branch (**`main`**) syncs into the Lovable editor.
- **Do not force-push** or rewrite published history (rebase/amend/squash of already-pushed commits) — that can break Lovable project history (`AGENTS.md`).
- Keep `main` in a working state when you push.
- Project editor: see the Lovable link in `README.md`.

Production must reach **Postgres** from the server runtime (`DATABASE_URL`, SSL if required). Persist **`public/uploads/`** (or use remote image URLs) so product photos survive deploys.

## Operational notes

- Checkout creates **unpaid** enquiry orders; staff confirm stock/price on WhatsApp.
- Card fields on `/cart` are not stored and must not be logged or messaged.
- Admin cookie: `gp_admin`, HMAC-signed, ~12 hours; first admin seeds from env when the table is empty.
- Reviews: without Places credentials, the UI uses fallback stats/reviews in code.

## Suggested deploy checklist

1. Set production `DATABASE_URL`, `ADMIN_*`, and optional Google keys.
2. Apply `db/postgres/schema.sql` (and reviews SQL if needed).
3. `npm run build` and verify `/api/health`.
4. Sign in to `/admin`, confirm products and store settings.
5. Place a test enquiry under COD limit and confirm WhatsApp + order row.
6. Push to `main` without rewriting history; confirm Lovable sync.
