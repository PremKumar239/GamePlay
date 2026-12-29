import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/shop')({
  validateSearch: (search: Record<string, unknown>) => ({
    category: typeof search['category'] === 'string' ? search['category'] : 'All',
    sub: typeof search['sub'] === 'string' ? search['sub'] : '',
    q: typeof search['q'] === 'string' ? search['q'] : '',
    deals: search['deals'] === true || search['deals'] === 'true',
    from: typeof search['from'] === 'string' ? search['from'] : '',
  }),
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'Shop Consoles, Games & Gaming Gear | GAME PLAY' },
      { name: 'description', content: 'Browse GAME PLAY consoles, controllers, games and gaming accessories. Enquire about availability with our Lahore store.' },
      { property: 'og:title', content: 'Shop Gaming Essentials | GAME PLAY' },
      { property: 'og:description', content: 'Explore consoles, games, controllers, headsets and special offers at GAME PLAY.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  return (
    <Storefront
      data={data}
      page="shop"
      initialCategory={search.category}
      initialSub={search.sub}
      initialQuery={search.q}
      initialDeals={search.deals}
      initialFrom={search.from}
    />
  );
}
