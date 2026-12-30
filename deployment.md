# Deployment

How to run, configure, and ship **GAME PLAY**.

**Production** runs on a shared **Devity VPS (Ubuntu)** with **Caddy**, **pm2**, and **Postgres**. It is **not** hosted on Lovable or Cloudflare. Lovable is only used for the editor and GitHub sync.

## Prerequisites

- **Node.js 22** + **npm** (local and VPS)
- **PostgreSQL** (local pgAdmin or the VPS database)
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

1. Create the Postgres database.
2. Run **`db/postgres/schema.sql`** in the Query Tool (full script).
3. Optional: **`db/postgres/google_reviews.sql`** for reviews cache (also created by app code when needed).
4. For Shopify import, also run **`db/postgres/shopify_import.sql`** (adds `products.shopify_key`). The app user must **own** the tables (or at least be able to `ALTER TABLE products`) or the import script fails.
5. Check connectivity:

```sh
node --env-file=.env scripts/check-db.mjs
```

`schema.sql` does **not** seed demo products. Add catalogue via admin or Shopify import (`scripts/import-shopify-products.mjs`). If subcategory filters mix games, controllers and consoles, run **`db/postgres/fix_product_subcategories.sql`** once on that database.

### Environment variables

Copy from `.env.example`. Never commit real secrets.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres URL (local or VPS) |
| `ADMIN_EMAIL` | First admin email if `admins` is empty |
| `ADMIN_PASSWORD` | First admin password — use a strong value on the VPS |
| `ADMIN_SESSION_SECRET` | HMAC secret for admin cookie |
| `PORT` | Local optional; **production uses `3300`** |
| `GOOGLE_PLACES_API_KEY` | Server-only Places API (reviews ~30 min cache) |
| `GOOGLE_PLACE_ID` | Optional; blank = auto-search for GAME PLAY Bahria |
| `PAYMENT_ENABLED` | `true` to offer Pay Online (Card) |
| `MBL_MODE` | `sandbox` or `live` — no code change |
| `MBL_*_SANDBOX` / `MBL_*_LIVE` | Meezan base URL, username, password for that mode |
| `MBL_CURRENCY_CODE` | PKR numeric code, default `586` |
| `APP_BASE_URL` | Public site origin. **Live mode requires https** |
| `FRONTEND_SUCCESS_URL` / `FRONTEND_FAILURE_URL` | `/order-success` and `/order-failed` on that origin |
| `TRUST_PROXY` | Keep `true` behind Caddy so rate limits see the real client IP |

If `DATABASE_URL` is unset, `src/lib/db.ts` falls back to a local default URL — prefer an explicit `.env`. On production, `GOOGLE_PLACES_API_KEY` may be unset; the UI then uses built-in fallback reviews.

### Dev server

```sh
npm run dev
```

Vite starts via `@lovable.dev/vite-tanstack-config` (port/host may be chosen by the sandbox). Open the printed Local URL (often `http://localhost:8080/`).

Useful checks:

- Storefront: `/` (SSR loader fetches `/api/products`, `/api/catalog`, `/api/settings`, `/api/reviews` — no sample catalog fallback)
- Cart: `/cart`
- Admin: `/admin`
- API: `GET /api/health` → `{ "ok": true, "database": "postgres" }`
- Slim products: `GET /api/products` returns grid fields only with `Cache-Control: private, no-store` (short in-memory server cache only)

### Scripts (Node)

```sh
# Shopify catalog import (needs DATABASE_URL; prefer --env-file=.env)
node --env-file=.env scripts/import-shopify-products.mjs --csv path/to/products.csv --dry-run
node --env-file=.env scripts/import-shopify-products.mjs --csv path/to/products.csv
node --env-file=.env scripts/check-shopify-import.mjs
node scripts/inspect-shopify-csv.mjs --csv path/to/products.csv
```

The import script downloads product images itself into **`public/uploads/shopify/`** (gitignored). The Shopify CSV is **not** in the repo — use the client export when re-importing. After importing images on a server where Caddy serves `/uploads`, ensure the files are world-readable, e.g. `chmod -R o+rX public/uploads`.

### Build & quality

Default `npm run build` targets Cloudflare via the Lovable Nitro defaults. For a **Node** server (what production uses), set the preset:

```sh
NITRO_PRESET=node-server npm run build
```

That produces **`.output/server/index.mjs`** (no `vite.config` change required). Other scripts:

```sh
npm run build:dev
npm run preview
npm run lint
npm test
```

## Lovable + GitHub (editor only)

This repo stays connected to **[Lovable](https://lovable.dev)** for editing and sync — **not** for production hosting.

- Push to **`main`** syncs into the Lovable editor.
- **Do not force-push** or rewrite published history — that can break Lovable project history (`AGENTS.md`).
- Keep `main` in a working state when you push.

## Production deployment

Shared **Devity VPS (Ubuntu)**. App path: **`/var/www/gameplay`**. Stack: **Node 22**, **pm2**, **Caddy** (ports 80/443), **Postgres**. Firewall allows SSH and web traffic only. **Do not use nginx or certbot** on this host — Caddy already owns 80/443 and issues certificates automatically.

### Runtime layout

| Piece | Detail |
|-------|--------|
| App directory | `/var/www/gameplay` |
| Process manager | pm2 process name `gameplay` |
| Node entry | `.output/server/index.mjs` |
| Listen port | **`3300`** (`PORT=3300`; other apps use common ports) |
| Database | Postgres database **`gameplay`**, app user **`gp_user`** |
| Uploads | `public/uploads/` on disk; Caddy serves `/uploads/*` from `public` |

Start the app **from the project folder** so uploads resolve to `process.cwd()/public/uploads`:

```sh
cd /var/www/gameplay
pm2 start .output/server/index.mjs --name gameplay --node-args="--env-file=.env"
```

Health check: `GET /api/health` → `{ "ok": true, "database": "postgres" }`.

### Production `.env` (on the VPS)

Required (values live only on the server — never commit them):

- `DATABASE_URL`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET`
- `PORT=3300`
- `PAYMENT_ENABLED`, `MBL_MODE=live`, live Meezan credentials, `APP_BASE_URL`, success/failure URLs, `TRUST_PROXY=true`

Optional: `GOOGLE_PLACES_API_KEY` / `GOOGLE_PLACE_ID` (unset → fallback reviews).

### Caddy reverse proxy + SSL

Config: **`/etc/caddy/Caddyfile`**. Game Play site block pattern:

```caddy
<hostname> {
    handle /uploads/* {
        root * /var/www/gameplay/public
        file_server
    }
    handle {
        reverse_proxy localhost:3300
    }
}
```

- `/uploads/*` is served **directly from** `/var/www/gameplay/public`, so **new admin uploads appear without a rebuild**.
- Everything else proxies to the Node app on **localhost:3300**.
- Caddy obtains TLS certificates automatically.
- After edits: `caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy`.

**Domains:** the site may be live temporarily on a test hostname (e.g. sslip.io). The intended domains are **`gameplaypakistan.com`** and **`www.gameplaypakistan.com`**. Once the client’s DNS A records resolve, add those hostnames to the Caddy block above and reload Caddy. Do not put server IPs in this repo.

### Database on the VPS

1. Create database `gameplay` and role `gp_user`.
2. Load **`db/postgres/schema.sql`**.
3. Grant **ownership** of all tables, sequences, the `public` schema, and the database to **`gp_user`**. This is required because `scripts/import-shopify-products.mjs` runs `ALTER TABLE products` and fails with “must be owner of table products” if the role only has limited grants.
4. Run **`db/postgres/shopify_import.sql`** before Shopify import if `shopify_key` is not present yet.
5. Optional: **`db/postgres/google_reviews.sql`**.
6. Run **`db/postgres/meezan_payments.sql`** so orders have gateway fields and `needs_review`.

### Shopify catalogue import (production)

- Source CSV: client Shopify export (e.g. `products_export_1.csv`) — **not stored in git**.
- Dry-run first, then import:

```sh
cd /var/www/gameplay
node --env-file=.env scripts/import-shopify-products.mjs --csv products_export_1.csv --dry-run
node --env-file=.env scripts/import-shopify-products.mjs --csv products_export_1.csv
chmod -R o+rX public/uploads
```

A successful import downloaded images into `public/uploads/shopify/` (hundreds of files / variants). Blank gift-card and draft rows may be skipped by the script. You do **not** need a DB dump or a zip of images if the import can download from Shopify URLs.

### Redeploy

```sh
cd /var/www/gameplay
git pull && npm i && NITRO_PRESET=node-server npm run build && pm2 restart gameplay
```

**Never delete `public/uploads/`** — it is gitignored and holds all product images. Prefer persistent disk; do not wipe it on deploy.

## Operational notes

- COD checkout creates **unpaid** orders, then shows Thank You.
- Pay Online redirects to Meezan. The return route marks the order `paid` only when `orderStatus === 2` and amount/currency match. A mismatch becomes `needs_review` and does **not** reduce stock.
- A reconciliation job starts with the Node process and then runs every 10 minutes for `pending` card orders older than 15 minutes. It uses a Postgres advisory lock held on one DB connection, so two pm2 instances cannot settle the same order twice.
- `/api/payment/create` is rate-limited. `TRUST_PROXY=true` reads Caddy `X-Forwarded-For`.
- After restart, logs should show `Payment mode: LIVE, gateway host: acquiring.meezanbank.com` (no secrets).
- Card numbers are entered only on the Meezan page and must not be logged.
- COD is only available under **Rs. 25,000**.
- Admin cookie: `gp_admin`, HMAC-signed, ~12 hours; first admin seeds from env when the table is empty.
- Storefront leaf routes use TanStack **route loaders** so SSR sends real DB data before paint. Client navigations show skeletons while loading, and error + retry on failure — never sample products/catalog.
- `GET /api/products` keeps a **~30s in-memory server cache** and responds with `Cache-Control: private, no-store` so browsers/proxies never replay deleted catalogue JSON. Admin product create/update/delete and stock PATCH call `invalidateProductsCache()`. After deploy, a `pm2 restart` also clears that process-local cache.
- Reviews: without Places credentials, `GET /api/reviews` may return saved/fallback review payload from the server; the storefront still only shows what that API returns (no client-side sample catalog).

## Still to do

- [ ] Add **gameplaypakistan.com** and **www.gameplaypakistan.com** to the Caddy site block once DNS A records resolve; validate and reload Caddy
- [ ] Set a **strong `ADMIN_PASSWORD`** on the VPS
- [ ] Redeploy so the VPS runs current `main` (SSR loaders; no hardcoded demo catalogue). Live `/api/products` already returns the Shopify catalogue — an old Node build is what still paints the 8 demos on `/shop`.
- [ ] Smoke-test live: shop, product page, admin, and a test order **under Rs. 25,000** that lands on Thank You, then WhatsApp and Continue Shopping
- [ ] Set up backups: nightly database dump **and** a copy of `public/uploads`

## Database changes

If a change requires SQL on production, document the **exact query** for a manual run on the VPS. Do not rely on undocumented migrations. Prefer additive, idempotent SQL where possible.

Meezan payments: run **`db/postgres/meezan_payments.sql`** on the VPS database after pulling this code. The app also applies the same additive statements on startup.
