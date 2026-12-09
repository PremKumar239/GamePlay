import { decorateCatalog, mapProductRow, type CatalogGroup, type Product, type StoreFacts } from '@/lib/store';
import type { ReviewsPayload } from '@/lib/reviews';

export type StorefrontBundle = {
  products: Product[];
  catalog: CatalogGroup[];
  facts: StoreFacts;
  reviews: Pick<ReviewsPayload, 'rating' | 'count'>;
};

type ProductRow = Parameters<typeof mapProductRow>[0];

async function readApiJson<T>(path: string): Promise<T> {
  if (import.meta.env.SSR) {
    const { handleApi } = await import('@/lib/api-server');
    const response = await handleApi(new Request(new URL(path, 'http://storefront.local')));
    const data = await response.json().catch(() => ({})) as { error?: string } & T;
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }
  const { apiRequest } = await import('@/lib/http');
  return apiRequest<T>(path);
}

/** Merge a full product (with description) into the slim grid catalog used by Storefront. */
export function withEnrichedProduct(bundle: StorefrontBundle, product: Product | null): StorefrontBundle {
  if (!product) return bundle;
  const products = [...bundle.products];
  const index = products.findIndex(item => item.id === product.id);
  if (index >= 0) products[index] = { ...products[index], ...product };
  else products.push(product);
  return { ...bundle, products };
}

export async function fetchProductById(id: number): Promise<Product | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  try {
    const result = await readApiJson<{ product: ProductRow }>(`/api/products/${id}`);
    return result.product ? mapProductRow(result.product) : null;
  } catch {
    return null;
  }
}

export async function fetchStorefrontBundle(): Promise<StorefrontBundle> {
  const [productsResult, catalogResult, settingsResult, reviewsResult] = await Promise.all([
    readApiJson<{ products: ProductRow[] }>('/api/products'),
    readApiJson<{ catalog: CatalogGroup[] }>('/api/catalog'),
    readApiJson<{ facts: StoreFacts | null }>('/api/settings'),
    readApiJson<ReviewsPayload>('/api/reviews'),
  ]);

  const facts = settingsResult.facts;
  if (!facts?.name || !facts.phone || !facts.whatsappNumber || !facts.address || !facts.closingTime) {
    throw new Error('Store settings are not configured.');
  }

  return {
    products: (productsResult.products ?? []).map(mapProductRow),
    catalog: decorateCatalog(catalogResult.catalog ?? []),
    facts,
    reviews: { rating: reviewsResult.rating, count: reviewsResult.count },
  };
}

/** Storefront shell plus a full single-product fetch for detail pages and SEO meta. */
export async function fetchStorefrontProductPage(productId: number): Promise<StorefrontBundle> {
  const [bundle, detail] = await Promise.all([
    fetchStorefrontBundle(),
    fetchProductById(productId),
  ]);
  return withEnrichedProduct(bundle, detail);
}
