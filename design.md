# Design

Visual system and UI patterns for the **GAME PLAY** storefront (Bahria Town, Lahore gaming store).

## Direction

- Light-first, premium gaming shop — green primary accent on white surfaces, dark ink for nav and footer.
- Brand-led layout: clear GAME PLAY lockup in the header, full-bleed hero, product photography as the main visual anchor.
- Shared shell across home, shop, contact, about, categories, cart, thank you, and product pages so navigation and look stay consistent.
- Use original / generated assets under `src/assets/` (and store uploads), not unlicensed competitor media.

## Typography

| Role | Font | Where |
|------|------|--------|
| Body / UI | **Manrope** (`--font-sans`) | Body copy, nav, product cards, forms |
| Display | **Barlow Condensed** (`--font-display`) | Hero titles, section display heads, admin titles |

Loaded from Google Fonts in the root route (weights ~400–800). Body base size is **14px**.

## Color tokens

Colors live in `src/styles.css` as **oklch** variables on `:root` (and `.dark` for charts/admin edges). Map new tokens through `@theme inline` as `--color-<name>`.

| Token | Role |
|-------|------|
| `--primary` | Brand green CTAs, badges, active nav, accents |
| `--ink` / `--ink-foreground` | Dark nav, footer, hero backdrop, admin gate |
| `--success` | In-stock / positive states |
| `--rating` | Review stars |
| `--destructive` | Errors / cancel states |
| `--background` / `--foreground` | Page canvas and text |
| `--muted` / `--muted-foreground` | Secondary surfaces and captions |
| `--border` | Dividers, cards, inputs |

WhatsApp controls use the platform green `#25d366` (not a theme token).

**Radius:** `--radius: 0.375rem`, with scaled `sm`–`4xl` steps.

## Layout primitives

- **`.store-container`** — full-width content with horizontal padding (16px desktop, 12px ≤900px).
- **Header** — brand | search | wishlist + cart (cart shows count badge and estimated total).
- **`.store-nav`** — ink bar; active/hover links use primary; Categories opens a mega menu.
- **Section heading** — bold title with a short primary underline bar.

## Key surfaces

### Hero & banners

- Home hero: **16/6** full-bleed carousel, crossfade slides every ~3s, optional arrows/dots.
- **Category banner grid** (after Shop by Category): **2×2** tiles for PlayStation, Xbox, Nintendo, and Meta, **8/3** aspect, `object-fit: contain` so full promo art (left copy + right product) stays visible. Each brand tile rotates every 3s in the same order: console, games, controllers, then a random banner, then the group repeats. Tiles link to the matching shop filter.
- Gift section uses a shorter carousel (**16/4**).

### Catalog

- Category tiles, product grid (4 columns desktop → 2 on mobile), cards with border, hover lift, wishlist heart, Add to Cart.
- **Shop by Category** tiles open that category’s shop page and hide the All Products / PlayStation / Xbox… filter bar. Other shop entry points (nav, mega menu, banners, footer) still show the category filter bar. Subcategory chips stay available.
- Homepage featured products capped at **8** items.
- Controllers showcase shows real controllers only (not racing gear).
- Homepage **Games Section** and **Controllers Section** use larger product images on a white stage, with no green backdrop.

### Cart & checkout

- Full **`/cart`** page (no side drawer). Add to Cart flies the product image to the header cart target.
- Checkout: name, phone, email, address, city, optional details; **card** or **COD under Rs. 25,000**.
- Payment radios: compact, right-aligned; card fields are client-side only (not stored / not sent on WhatsApp).
- Submit places a Postgres enquiry, then opens the **Thank You** page. The customer can **Send Order Details via WhatsApp** or **Continue Shopping**. WhatsApp is opened only when they choose that button. **No payment is taken on the site**. Card numbers are never stored or sent on WhatsApp.

### Reviews & contact

- Fixed Reviews tab + drawer (Google Places–backed cache when configured).
- Contact block: address, phone, hours, maps, WhatsApp.

### Admin

- Separate ink sidebar shell at `/admin` (login gate, products, orders, messages, tax, inventory, settings).

## Components & patterns

- **shadcn / Radix** primitives under `src/components/ui/`.
- **Button** variants of note: `shop` (primary CTA), `dark` (filters), `banner` (outline on media).
- **Icons:** lucide-react.
- Motion: scroll/view reveals, hover scale on media where intended, cart bump + fly-to-cart; respect `prefers-reduced-motion`.

## Breakpoints (custom CSS)

| Width | Behavior |
|-------|----------|
| ≤1100px | Compact header labels; tighter hero type |
| ≤900px | Mobile header/search stack; 2-col products; accordion mega menu; stacked promos |
| ≤640px | Cart summary stacks |
| ≤560px | Category banners single column |

## Adding UI

1. Prefer existing tokens and storefront classes over one-off colors.
2. New semantic colors: add to `:root` / `.dark`, then `@theme inline`.
3. Keep one job per section; avoid cluttering the first viewport (hero stays brand + one story + CTA + dominant image).
4. Match existing spacing density and the green-underline section pattern.
