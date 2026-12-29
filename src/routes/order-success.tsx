import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { fetchStorefrontBundle } from '@/lib/storefront-data';

export const Route = createFileRoute('/order-success')({
  loader: () => fetchStorefrontBundle(),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: () => ({
    meta: [
      { title: 'Payment successful | GAME PLAY' },
      { name: 'description', content: 'Your GAME PLAY card payment was confirmed.' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: OrderSuccessPage,
});

function OrderSuccessPage() {
  const data = Route.useLoaderData();
  return <Storefront data={data} page="pay-success" />;
}
