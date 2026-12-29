import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/order-failed')({
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'Payment failed | GAME PLAY' },
      { name: 'description', content: 'Your GAME PLAY card payment was not completed.' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: OrderFailedPage,
});

function OrderFailedPage() {
  const data = Route.useLoaderData();
  return <Storefront data={data} page="pay-failed" />;
}
