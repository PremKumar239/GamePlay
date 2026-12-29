import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/thank-you')({
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'Thank You | GAME PLAY' },
      { name: 'description', content: 'Your GAME PLAY order enquiry is saved. Share the details on WhatsApp or continue shopping.' },
      { property: 'og:title', content: 'Thank You | GAME PLAY' },
      { property: 'og:description', content: 'Order received. GAME PLAY confirms stock and price before you pay.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: ThankYouPage,
});

function ThankYouPage() {
  const data = Route.useLoaderData();
  return <Storefront data={data} page="thanks" />;
}
