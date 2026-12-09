import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/contact')({
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'Visit & Contact GAME PLAY | Bahria Town Lahore' },
      { name: 'description', content: 'Find GAME PLAY in Bahria Town Lahore. Call or WhatsApp for stock, prices and store hours.' },
      { property: 'og:title', content: 'Visit GAME PLAY in Lahore' },
      { property: 'og:description', content: 'Store location, phone, closing time and customer review summary for GAME PLAY, Bahria Town Lahore.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const data = Route.useLoaderData();
  return <Storefront data={data} page="contact" />;
}
