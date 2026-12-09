# Structure

Architecture of the **GAME PLAY** TanStack Start storefront: routes, components, data, and admin.

## Stack

- **React 19** + **TanStack Start / Router** (file-based routes)
- **TanStack Query** at the root
- **Tailwind CSS v4** + global `src/styles.css`
- **Postgres** via `pg` (`src/lib/db.ts`) — server-side only
- **Vitest** for unit / routing tests

Orders are **WhatsApp enquiries**, not a payment gateway. Cart and wishlist live in a React provider for the session (not localStorage).

## Folder layout

```
src/
  routes/              # TanStack file routes (+ routeTree.gen.ts)
  components/
    storefront.tsx     # Main storefront UI shell
    shopping-context.tsx
    product-showcase.tsx
    reviews-panel.tsx
    admin/             # Admin pages + shell
    ui/                # shadcn-style primitives
  lib/
    store.ts           # Browser-safe catalog fallbacks + API loaders
    api-server.ts      # All /api handlers
    db.ts              # Postgres pool
    admin.ts           # Admin API client helpers
    checkout.ts        # COD limit + validation helpers
    fly-to-cart.ts
    google-reviews.ts / reviews.ts
    http.ts
  assets/              # Banners, promo art, category images
  styles.css
  server.ts            # Fetch handler: /api then SSR
  router.tsx
db/postgres/           # schema.sql, shopify_import.sql, google_reviews.sql
scripts/               # DB check, Shopify import helpers
public/uploads/        # Product images (mostly gitignored)
supabase/migrations/   # Historical SQL reference (app uses pg + db/postgres)
```

## Routes

| Path | File | Presentation |
|------|------|----------------|
| `/` | `index.tsx` | Storefront home |
| `/shop` | `shop.tsx` | Shop + search: `category`, `sub`, `q`, `deals` |
| `/product/$productId` | `product.$productId.tsx` | Product detail |
| `/cart` | `cart.tsx` | Cart + checkout form |
| `/categories` | `categories.tsx` | Category directory |
| `/about` | `about.tsx` | About |
| `/contact` | `contact.tsx` | Contact |
| `/admin/*` | `admin.tsx` + nested routes | Admin shell (noindex) |

Root (`__root.tsx`) wraps the tree with fonts, CSS, `QueryClientProvider`, and **`ShoppingProvider`**.

Home, shop, contact (and the other storefront pages) share **`Storefront`** so nav and design stay aligned (`AGENTS.md`).

## Core modules

### Storefront (`components/storefront.tsx`)

Single presentation layer for header, nav, mega menu, home sections (hero, categories, rotating category banners, showcases, gift cards, featured products), shop grid, cart page, contact, about, and product detail.

### Shopping context

- `cart`: `Record<productId, quantity>`
- `favorites`: wishlist ids
- `wishOnly`: filter toggle  
Survives in-app navigation for the session; cleared on full reload.

### `lib/store.ts`

- Fallback sample `products` / `catalog` / store facts for SSR and offline-friendly UI
- Loaders: `loadProductsFromDatabase`, `loadCatalogFromDatabase`, `loadStoreFacts`, `loadReviews`
- Helpers: `money`, `filterProducts`, `shopSearch`, `whatsappTo`, `placeEnquiry`, `placeContactMessage`

### API (`lib/api-server.ts` via `server.ts`)

Public examples:

- `GET /api/products`, `/api/catalog`, `/api/settings`, `/api/reviews`, `/api/health`
- `POST /api/enquiries` — order + line items; COD blocked if total ≥ Rs. 25,000; no card PAN stored
- `POST /api/contact`

Admin routes under `/api/admin/*` (cookie session `gp_admin`).

### Checkout (`lib/checkout.ts`)

- `COD_LIMIT = 25000`
- Email / phone / card format validators (UX only)

## Data flow

```mermaid
flowchart LR
  Browser --> Storefront
  Storefront --> ShoppingProvider
  Storefront --> APIs["/api/*"]
  APIs --> Postgres
  Storefront --> WhatsApp["WhatsApp enquiry"]
  Admin["/admin"] --> APIs
```

1. Catalog/settings/reviews load from `/api/*` when the DB is available; otherwise fallbacks in `store.ts`.
2. Add to Cart updates context and may run `flyToCart`.
3. Cart submit → `POST /api/enquiries` → `orders` / `order_items` → WhatsApp message (no card number).
4. Admin manages products, categories, orders, messages, tax, inventory, and store settings against the same Postgres database.

## Database

Canonical schema: **`db/postgres/schema.sql`** (also seeds **8 sample products** — remove after a real import).

Typical tables: `products`, `categories`, `subcategories`, `orders`, `order_items`, `contact_messages`, `store_settings`, `tax_settings`, `admins`, plus reviews cache (see `google_reviews.sql` / auto-create in code).

- **`db/postgres/shopify_import.sql`** — adds `products.shopify_key` for idempotent Shopify upserts. The DB role used by the import must **own** `products` (import runs `ALTER TABLE`).
- Shopify CSV import: `scripts/import-shopify-products.mjs` downloads images into `public/uploads/shopify/` and upserts products. The CSV itself is **not** in the repo.

Production Postgres (VPS) uses database **`gameplay`** and app user **`gp_user`**. See **`deployment.md`**.

## Admin

- URL: `/admin` (login every visit via shell; bootstrap admin from env if `admins` is empty).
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

Under `src/test/`: store, checkout, admin tax helpers, reviews, showcase, app routing. Run with `npm test`.

## Conventions

- Prefer extending `Storefront` + `store.ts` over new parallel shells.
- Keep API handlers in `api-server.ts`; keep browser-safe helpers free of Node/DB imports.
- Do not treat the cart as a payment confirmation — stock and price are confirmed by the store.
- Any production DB change should include the exact SQL for a manual VPS run (see `deployment.md`).
