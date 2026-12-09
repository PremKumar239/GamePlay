import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/')({
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'GAME PLAY | Consoles, Games & Accessories in Lahore' },
      { name: 'description', content: 'Discover consoles, video games and gaming accessories at GAME PLAY, Bahria Town Lahore.' },
      { property: 'og:title', content: 'GAME PLAY | Your Next Level Starts Here' },
      { property: 'og:description', content: 'Explore consoles, games and accessories. Visit GAME PLAY in Bahria Town, Lahore.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const data = Route.useLoaderData();
  return <Storefront data={data} />;
}
