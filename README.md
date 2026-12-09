# Neo Game Corner

Create a modern, premium gaming website for GAME PLAY, using https://eezepc.com/ as the main design reference. Make the website closely match the reference in layout, visual style, colors, typography, navigation, banners, gaming product cards, spacing, and overall user experience. Recreate the same style of banners using suitable gaming imagery, with similar layouts and visual impact.

Add smooth animations, hover effects, scroll reveals, animated buttons, and subtle transitions for a polished gaming experience. Make the website responsive on desktop, tablet, and mobile. Include a professional homepage, gaming banners, featured games, gaming accessories, product categories, special offers, and a footer. Use high-quality gaming images and a premium gaming aesthetic. Keep the design visually close to the reference instead of creating a completely different template.

Business details:

Name: GAME PLAY

Category: Video Game Store

Rating: 4.8/5 (76 reviews)

Address: 1st Floor, 66B, Sector C Commercial Area, Bahria Town, Lahore, 56000, Pakistan

Phone: 0323 5551600

Opening status: Open, closes at 11:30 PM

Include a contact section with the address, phone number, opening hours, Google Maps location, and customer reviews. Add clear navigation and prominent shopping buttons.

Important: Prioritize matching the reference website as closely as possible, including its banner style and visual structure. Do not use a generic gaming template. Build a complete, polished frontend with working navigation, responsive layouts, and smooth animations. Reuse the reference website's actual assets only where they are accessible and permitted; otherwise, create visually similar gaming banners. Keep the implementation clean and consistent.

This project was built with [Lovable](https://lovable.dev). Lovable is used for the **editor and GitHub sync only** — production is self-hosted.

## Docs

- [`design.md`](design.md) — visual system and UI patterns
- [`structure.md`](structure.md) — routes, modules, data flow
- [`deployment.md`](deployment.md) — local setup, Shopify import, and **production VPS** (Caddy, pm2, Postgres)

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d10561bc-41dd-48c7-86a0-0f79ce20fd18).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Production

Live hosting is a **Devity Ubuntu VPS**: Node 22 + **pm2**, **Caddy** (TLS + `/uploads` file server), Postgres. Build with `NITRO_PRESET=node-server`. Intended domains: **gameplaypakistan.com** / **www.gameplaypakistan.com**. Full runbook: [`deployment.md`](deployment.md).

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
