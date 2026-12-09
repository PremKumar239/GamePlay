import { createFileRoute } from '@tanstack/react-router';
import { Storefront } from '@/components/storefront';
import { StorefrontError, StorefrontPending } from '@/components/storefront-states';
import { getProduct } from '@/lib/store';
import { fetchStorefrontProductPage } from '@/lib/storefront-data';

export const Route = createFileRoute('/product/$productId')({
  loader: ({ params }) => fetchStorefrontProductPage(Number(params.productId)),
  pendingComponent: StorefrontPending,
  errorComponent: StorefrontError,
  head: ({ params, loaderData }) => {
    const product = loaderData ? getProduct(Number(params.productId), loaderData.products) : null;
    const title = product ? `${product.name} | GAME PLAY` : 'Product | GAME PLAY';
    const description = product?.description || 'View product details, stock and price at GAME PLAY, Bahria Town, Lahore. Enquire on WhatsApp.';
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const data = Route.useLoaderData();
  const { productId } = Route.useParams();
  return <Storefront data={data} page="product" productId={Number(productId)} />;
}
