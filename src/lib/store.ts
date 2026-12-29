import handheldImage from '@/assets/product-5.jpg';
import appleCard from '@/assets/gift-card-apple.jpg';
import playstationCard from '@/assets/gift-card-playstation.jpg';
import xboxCard from '@/assets/gift-card-xbox.jpg';
import nintendoCard from '@/assets/gift-card-nintendo.jpg';
import steamCard from '@/assets/gift-card-steam.jpg';
import itunesCard from '@/assets/gift-card-itunes.jpg';
import robloxCard from '@/assets/gift-card-roblox.jpg';
import playstationCategory from '@/assets/category-playstation.png';
import xboxCategory from '@/assets/category-xbox.png';
import metaCategory from '@/assets/category-meta.png';
import mobilesCategory from '@/assets/category-mobiles.png';
import laptopCategory from '@/assets/category-laptop.png';
import giftCardsCategory from '@/assets/category-gift-cards.jpg';
import { apiRequest } from '@/lib/http';
import type { ReviewsPayload } from '@/lib/reviews';

/** Static category tile images only — catalogue structure comes from the database. */
const categoryImages: Record<string, string> = {
  PlayStation: playstationCategory,
  Xbox: xboxCategory,
  Meta: metaCategory,
  Nintendo: handheldImage,
  Mobiles: mobilesCategory,
  Laptop: laptopCategory,
  'Gift Cards': giftCardsCategory,
};

export const mailTo = (email: string, subject: string, body: string) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const whatsappTo = (number: string, text: string) => `https://wa.me/${internationalNumber(number)}?text=${encodeURIComponent(text)}`;
export const phoneLink = (phone: string) => `tel:+${internationalNumber(phone)}`;
function internationalNumber(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
}

export type Product = {
  id: number;
  name: string;
  category: string;
  image: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  group?: string;
  subcategory?: string;
  description?: string;
  stock?: number;
};

export type CatalogGroup = { name: string; label: string; image?: string; subcategories: string[] };

export type GiftBrand = { name: string; tone: string; image: string };
export const giftBrands: GiftBrand[] = [
  { name: 'Apple', tone: 'apple', image: appleCard },
  { name: 'PlayStation', tone: 'ps', image: playstationCard },
  { name: 'Xbox', tone: 'xbox', image: xboxCard },
  { name: 'Nintendo eShop', tone: 'nintendo', image: nintendoCard },
  { name: 'Steam', tone: 'steam', image: steamCard },
  { name: 'iTunes', tone: 'itunes', image: itunesCard },
  { name: 'Roblox', tone: 'roblox', image: robloxCard },
];
export const giftAmounts = [1500, 3000, 5000, 8000, 12000, 20000, 35000];

export const SHOP_FROM_CATEGORIES = 'shop-by-category';
export const shopSearch = (category = 'All', sub = '', q = '', deals = false, from = '') => ({ category, sub, q, deals, from });
export const money = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;
export const getProduct = (id: number, source: Product[]) => source.find(product => product.id === id) ?? null;

type ProductRow = {
  id: number;
  name: string;
  category: string;
  group_name: string | null;
  subcategory: string | null;
  image_url?: string | null;
  price: number;
  old_price: number | null;
  badge: string | null;
  description?: string | null;
  stock?: number | null;
};

export function mapProductRow(row: ProductRow): Product {
  const product: Product = {
    id: row.id,
    name: row.name,
    category: row.category,
    image: row.image_url || '',
    price: Number(row.price),
  };
  if (row.group_name) product.group = row.group_name;
  if (row.subcategory) product.subcategory = row.subcategory;
  if (row.old_price != null) product.oldPrice = Number(row.old_price);
  if (row.badge) product.badge = row.badge;
  if (row.description) product.description = row.description;
  if (typeof row.stock === 'number') product.stock = row.stock;
  return product;
}

export function decorateCatalog(remote: CatalogGroup[]): CatalogGroup[] {
  return remote.map(group => {
    const image = group.image || categoryImages[group.name];
    return image ? { ...group, image } : { ...group };
  });
}

export type StoreFacts = { name: string; phone: string; whatsappNumber: string; address: string; closingTime: string };

export async function loadReviews(): Promise<ReviewsPayload> {
  return apiRequest<ReviewsPayload>('/api/reviews');
}

export async function loadProductsFromDatabase(): Promise<Product[]> {
  const result = await apiRequest<{ products: ProductRow[] }>('/api/products');
  return (result.products ?? []).map(mapProductRow);
}

export async function loadCatalogFromDatabase(): Promise<CatalogGroup[]> {
  const result = await apiRequest<{ catalog: CatalogGroup[] }>('/api/catalog');
  return decorateCatalog(result.catalog ?? []);
}

export async function loadStoreFacts(): Promise<StoreFacts> {
  const result = await apiRequest<{ facts: StoreFacts | null }>('/api/settings');
  if (!result.facts?.name || !result.facts.phone || !result.facts.whatsappNumber || !result.facts.address || !result.facts.closingTime) {
    throw new Error('Store settings are not configured.');
  }
  return result.facts;
}

export async function placeEnquiry(input: {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  details?: string;
  payment_method?: 'card' | 'cod' | 'whatsapp';
  items: { product_id: number; quantity: number }[];
}) {
  return apiRequest<{ orderNumber: string; checkoutToken: string }>('/api/enquiries', { method: 'POST', body: JSON.stringify(input) });
}

export async function loadPaymentAvailability() {
  const result = await apiRequest<{ enabled: boolean }>('/api/payment/public');
  return Boolean(result.enabled);
}

export async function createOnlinePayment(orderNumber: string, checkoutToken: string) {
  return apiRequest<{ formUrl: string }>('/api/payment/create', {
    method: 'POST',
    body: JSON.stringify({ orderNumber, checkoutToken }),
  });
}

export async function placeContactMessage(name: string, email: string, phone: string, message: string) {
  const result = await apiRequest<{ id: number }>('/api/contact', { method: 'POST', body: JSON.stringify({ name, email, phone, message }) });
  return result.id;
}

function sameLabel(left?: string, right?: string) {
  return (left ?? '').trim().toLowerCase() === (right ?? '').trim().toLowerCase();
}

export function filterProducts(category: string, query: string, deals = false, subcategory = '', source: Product[]) {
  return source.filter(p => {
    const inGroup = category !== 'All' && sameLabel(p.group, category);
    const inLegacy = category !== 'All' && sameLabel(p.category, category);
    const matchesCategory = category === 'All' || inGroup || inLegacy;
    const matchesSub = !subcategory || sameLabel(p.subcategory, subcategory);
    return matchesCategory && matchesSub && p.name.toLowerCase().includes(query.toLowerCase()) && (!deals || Boolean(p.oldPrice));
  });
}

export const cartTotal = (cart: Record<number, number>, source: Product[]) =>
  source.reduce((sum, p) => sum + p.price * (cart[p.id] ?? 0), 0);

export type PlacedOrderLine = { name: string; quantity: number; price: number };
export type PlacedOrder = {
  orderNumber: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  details: string;
  payment: 'card' | 'cod';
  items: PlacedOrderLine[];
  total: number;
  checkoutToken?: string;
};

const PLACED_ORDER_KEY = 'gp-last-order';

export function paymentLabel(payment: PlacedOrder['payment']) {
  return payment === 'cod'
    ? 'Cash on delivery'
    : 'Pay Online (Card)';
}

export function orderWhatsAppText(order: PlacedOrder) {
  return [
    'Hi GAME PLAY! Here are my order details.',
    `Order: ${order.orderNumber}`,
    ...order.items.map(item => `${item.quantity} × ${item.name} (${money(item.price)}) = ${money(item.price * item.quantity)}`),
    `Total: ${money(order.total)}`,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Email: ${order.email}`,
    `Address: ${order.address}`,
    `City: ${order.city}`,
    order.details ? `Details: ${order.details}` : '',
    `Payment: ${paymentLabel(order.payment)}`,
  ].filter(Boolean).join('\n');
}

function isPlacedOrder(value: unknown): value is PlacedOrder {
  if (!value || typeof value !== 'object') return false;
  const order = value as PlacedOrder;
  return Boolean(order.orderNumber && order.name && order.phone && Array.isArray(order.items) && typeof order.total === 'number');
}

export function savePlacedOrder(order: PlacedOrder) {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(PLACED_ORDER_KEY, JSON.stringify(order));
}

export function loadPlacedOrder(): PlacedOrder | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PLACED_ORDER_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPlacedOrder(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
