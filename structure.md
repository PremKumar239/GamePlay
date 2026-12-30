# Structure

Architecture of the **GAME PLAY** TanStack Start storefront: routes, components, data, and admin.

## Stack

- **React 19** + **TanStack Start / Router** (file-based routes)
- **TanStack Query** at the root
- **Tailwind CSS v4** + global `src/styles.css`
- **Postgres** via `pg` (`src/lib/db.ts`) — server-side only
- **Vitest** for unit / routing tests

Cash on delivery stays an unpaid enquiry. Card checkout uses Meezan Bank EPG (redirect). Cart and wishlist live in a React provider for the session (not localStorage).

## Folder layout

```
src/
  routes/              # TanStack file routes (+ routeTree.gen.ts)
  components/
    storefront.tsx     # Main storefront UI shell (receives loader data)
    storefront-states.tsx  # Pending skeletons + error/retry UI
    shopping-context.tsx   # Cart / wishlist only (no catalog seed)
    product-showcase.tsx
    reviews-panel.tsx
    admin/             # Admin pages + shell
    ui/                # shadcn-style primitives
  lib/
    store.ts           # Browser-safe helpers + client API loaders (no sample catalog)
    storefront-data.ts # fetchStorefrontBundle for SSR + client
    api-server.ts      # All /api handlers (+ products cache)
    payment-api.ts     # /api/payment/* create, return, fail
    payment-orders.ts  # Order settlement, stock, reconciliation
    payment-decision.ts # paid / failed / needs_review rules
    db.ts              # Postgres pool
    admin.ts           # Admin API client helpers
    checkout.ts        # COD limit + validation helpers
    fly-to-cart.ts
    google-reviews.ts / reviews.ts
    http.ts
  config/
    payment.config.ts  # MBL_MODE, credentials, https return URLs
  services/
    meezanPayment.service.ts
  assets/              # Banners, promo art, category images
  styles.css
  server.ts            # Fetch handler: /api then SSR
  router.tsx
db/postgres/           # schema.sql, shopify_import.sql, google_reviews.sql, meezan_payments.sql
scripts/               # DB check, Shopify import helpers
public/uploads/        # Product images (mostly gitignored)
supabase/migrations/   # Historical SQL reference (app uses pg + db/postgres)
```

## Routes

| Path | File | Presentation |
|------|------|----------------|
| `/` | `index.tsx` | Storefront home |
| `/shop` | `shop.tsx` | Shop + search: `category`, `sub`, `q`, `deals`, `from` |
| `/product/$productId` | `product.$productId.tsx` | Product detail |
| `/cart` | `cart.tsx` | Cart + checkout form |
| `/thank-you` | `thank-you.tsx` | Post-order thank you (noindex) |
| `/order-success` | `order-success.tsx` | Card payment confirmed (noindex) |
| `/order-failed` | `order-failed.tsx` | Card payment not completed (noindex) |
| `/categories` | `categories.tsx` | Category directory |
| `/about` | `about.tsx` | About |
| `/contact` | `contact.tsx` | Contact |
| `/admin/*` | `admin.tsx` + nested routes | Admin shell (noindex) |

Root (`__root.tsx`) wraps the tree with fonts, CSS, `QueryClientProvider`, and **`ShoppingProvider`**.

Home, shop, contact (and the other storefront pages) share **`Storefront`** so nav and design stay aligned (`AGENTS.md`). Each of those leaf routes has a **loader** that calls `fetchStorefrontBundle`.

## Core modules

### Storefront (`components/storefront.tsx`)

Single presentation layer for header, nav, mega menu, home sections, shop grid, cart, contact, about, and product detail. It takes a required **`data: StorefrontBundle`** prop from the route loader — it does **not** seed UI from sample products/catalog.

### Loading & errors (`components/storefront-states.tsx`)

- **`pendingComponent`**: skeleton placeholders for header/nav, category tiles, and product grid while the loader runs (client navigations).
- **`errorComponent`**: message + **Try again** (`router.invalidate()` + reset). Never falls back to dummy catalog data.

### Shopping context

- `cart`: `Record<productId, quantity>`
- `favorites`: wishlist ids
- `wishOnly`: filter toggle  
- `lastOrder`: snapshot of the most recently placed order (also kept in `sessionStorage` so `/thank-you` can reload in the same tab)

Cart and wishlist survive in-app navigation for the session and clear on full reload. `lastOrder` survives a same-tab reload so the customer can still send WhatsApp details. The provider does **not** hold products or catalog.

### `lib/store.ts`

Browser-safe helpers only (no sample `products` / `catalog` / `defaultFacts` / `business`):

- Money, links: `money`, `mailTo`, `whatsappTo`, `phoneLink`, `shopSearch`
- Catalog helpers: `mapProductRow`, `decorateCatalog` (static category tile images), `filterProducts`, `getProduct`, `cartTotal`
- Gift UI constants: `giftBrands`, `giftAmounts`
- Client loaders: `loadProductsFromDatabase`, `loadCatalogFromDatabase`, `loadStoreFacts`, `loadReviews`
- Mutations: `placeEnquiry`, `placeContactMessage`

### `lib/storefront-data.ts`

`fetchStorefrontBundle()` loads **real** data in parallel:

| Source | Used for |
|--------|----------|
| `GET /api/products` | Product grid / detail from DB |
| `GET /api/catalog` | Categories + subcategories (+ `decorateCatalog` images) |
| `GET /api/settings` | Store facts (throws if incomplete) |
| `GET /api/reviews` | Rating / count for contact & about |

On SSR it calls `handleApi` directly; in the browser it uses `apiRequest`.

### API (`lib/api-server.ts` via `server.ts`)

Public examples:

- `GET /api/products` — **slim** grid fields only (`id`, `name`, `category`, `group_name`, `subcategory`, `image_url`, `price`, `old_price`, `badge`, `stock`). No `description` / `image_key`. **~30s in-memory server cache** + `Cache-Control: private, no-store` (browsers must not keep deleted items). Cache cleared via `invalidateProductsCache()` after admin product POST/PUT/DELETE and stock PATCH.
- `GET /api/catalog`, `/api/settings`, `/api/reviews`, `/api/health`
- `POST /api/enquiries` — order + line items; COD blocked if total ≥ Rs. 25,000; no card PAN stored
- `GET /api/payment/public` — `{ enabled }` for the checkout Pay Online option
- `POST /api/payment/create` — loads the DB total, registers with Meezan, returns `{ formUrl }`; rate-limited
- `GET /api/payment/return` and `GET /api/payment/fail` — confirm `orderStatus === 2` plus amount/currency, then redirect
- `POST /api/contact`

Admin routes under `/api/admin/*` (cookie session `gp_admin`).

### Checkout (`lib/checkout.ts`)

- `COD_LIMIT = 25000`
- Email / phone / card format validators (UX only)

## Data flow

```mermaid
flowchart LR
  RouteLoader["Route loader"] --> Bundle["fetchStorefrontBundle"]
  Bundle --> SSR["SSR handleApi"]
  Bundle --> Client["Client apiRequest"]
  SSR --> APIs["/api/products catalog settings reviews"]
  Client --> APIs
  APIs --> Postgres
  RouteLoader --> Storefront
  Storefront --> ShoppingProvider
  Storefront --> WhatsApp["WhatsApp enquiry"]
  Admin["/admin mutations"] --> Invalidate["invalidateProductsCache"]
```

1. Storefront leaf routes load the bundle in the **TanStack route loader** so SSR can send real products/catalog/settings/reviews before first paint.
2. While the loader is pending on client navigations, **skeletons** show. On failure, **error + retry** — never sample store data.
3. Add to Cart updates context and may run `flyToCart`.
4. Cart submit → `POST /api/enquiries` → `orders` / `order_items`. COD goes to `/thank-you`. Pay Online calls `/api/payment/create` and redirects to Meezan. Return/fail routes mark `paid`, `failed`, or `needs_review`. Card numbers are never stored.
5. Admin product/stock mutations invalidate the public products cache so the storefront sees fresh stock and catalogue.

## Database

Canonical schema: **`db/postgres/schema.sql`** (no demo product seed — catalogue from admin or Shopify import).

Typical tables: `products`, `categories`, `subcategories`, `orders`, `order_items`, `contact_messages`, `store_settings`, `tax_settings`, `admins`, plus reviews cache (see `google_reviews.sql` / auto-create in code).

- **`db/postgres/shopify_import.sql`** — adds `products.shopify_key` for idempotent Shopify upserts. The DB role used by the import must **own** `products` (import runs `ALTER TABLE`).
- **`db/postgres/fix_product_subcategories.sql`** — recategorizes products whose `subcategory` does not match the item (for example games or controllers stored as Consoles). Run it manually when shop subcategory filters show mixed products.
- **`db/postgres/meezan_payments.sql`** — adds gateway order fields and payment statuses `pending`, `failed`, `needs_review`. Run it on local Postgres and the VPS.
- Shopify CSV import: `scripts/import-shopify-products.mjs` downloads images into `public/uploads/shopify/` and upserts products. The CSV itself is **not** in the repo.

Production Postgres (VPS) uses database **`gameplay`** and app user **`gp_user`**. See **`deployment.md`**.

## Admin

- URL: `/admin` (login every visit via shell; bootstrap admin from env if `admins` is empty). Orders show `payment_status` (`pending`, `paid`, `failed`, `needs_review`, …) and the Meezan `gateway_order_id`.
- Areas: dashboard, products, categories, orders, messages, sales, tax, inventory, settings.
- Uploads write to **`public/uploads/`** (`process.cwd()`). On production, Caddy serves `/uploads/*` from that folder so new images appear without rebuilding the Node app. Never delete `public/uploads/` on deploy.

## Hosting (summary)

| Environment | Role |
|-------------|------|
| Lovable + GitHub | Editor and sync only — not the live host |
| Devity VPS | Production: Node 22 + pm2 + Caddy + Postgres at `/var/www/gameplay` |
| Build | `NITRO_PRESET=node-server npm run build` → `.output/server/index.mjs` |
| Proxy | Caddy reverse-proxies the app on port **3300**; SSL via Caddy |

Full runbooks, Caddyfile pattern, redeploy steps, and checklists: **`deployment.md`**.

## Tests

Under `src/test/`: store helpers (local fixtures — no production dummy catalog), checkout, admin tax helpers, reviews, showcase, app routing, Meezan payment decisions and mocked gateway responses. Run with `npm test`.

## Conventions

- Prefer extending `Storefront` + route loaders over client `useEffect` catalog fetches.
- Keep API handlers in `api-server.ts`; keep browser-safe helpers free of Node/DB imports.
- Treat a card order as paid only after Meezan reports `orderStatus === 2` and the amount/currency match the DB total.
- Any production DB change should include the exact SQL for a manual VPS run (see `deployment.md`).
