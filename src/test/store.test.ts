import { describe, expect, it } from 'vitest';
import {
  cartTotal,
  decorateCatalog,
  filterProducts,
  getProduct,
  mapProductRow,
  mailTo,
  money,
  orderWhatsAppText,
  phoneLink,
  savePlacedOrder,
  loadPlacedOrder,
  shopSearch,
  SHOP_FROM_CATEGORIES,
  whatsappTo,
  type CatalogGroup,
  type Product,
} from '@/lib/store';
import { withEnrichedProduct, type StorefrontBundle } from '@/lib/storefront-data';

const sampleProducts: Product[] = [
  { id: 1, name: 'PlayStation 5 Console', category: 'Consoles', group: 'PlayStation', subcategory: 'Consoles', image: '', price: 189999, oldPrice: 199999 },
  { id: 2, name: 'DualSense Wireless Controller — White', category: 'Controllers', group: 'PlayStation', subcategory: 'Controllers', image: '', price: 16999 },
  { id: 3, name: 'Xbox Series X', category: 'Consoles', group: 'Xbox', subcategory: 'Consoles', image: '', price: 179999 },
  { id: 4, name: 'Meta Quest 3', category: 'VR', group: 'Meta', subcategory: 'Headsets', image: '', price: 149999 },
  { id: 5, name: 'Nintendo Switch OLED', category: 'Consoles', group: 'Nintendo', subcategory: 'Consoles', image: '', price: 99999, oldPrice: 109999 },
  { id: 6, name: 'Gaming Laptop', category: 'Computers', group: 'Laptop', subcategory: 'Windows', image: '', price: 249999 },
  { id: 7, name: 'Spider-Man 2', category: 'Games', group: 'PlayStation', subcategory: 'Games', image: '', price: 14999 },
  { id: 8, name: 'Pulse 3D Headset', category: 'Audio', group: 'PlayStation', subcategory: 'Accessories', image: '', price: 24999, oldPrice: 29999 },
];

const sampleCatalog: CatalogGroup[] = [
  { name: 'PlayStation', label: 'Consoles & games', subcategories: ['Consoles', 'Controllers', 'Games', 'Accessories'] },
  { name: 'Xbox', label: 'Consoles & games', subcategories: ['Consoles', 'Controllers', 'Games'] },
  { name: 'Meta', label: 'VR headsets', subcategories: ['Headsets'] },
  { name: 'Nintendo', label: 'Handhelds & games', subcategories: ['Consoles', 'Games'] },
  { name: 'Mobiles', label: 'Phones', subcategories: ['Apple', 'Samsung', 'Mi', 'Vivo', 'OPPO', 'Accessories'] },
  { name: 'Laptop', label: 'PCs', subcategories: ['Windows', 'Mac'] },
  { name: 'Gift Cards', label: 'Digital credit', subcategories: ['Apple', 'PlayStation', 'Xbox', 'Nintendo eShop', 'Steam', 'iTunes', 'Roblox'] },
];

describe('Store contact helpers', () => {
  it('builds a call link from a local phone number', () => expect(phoneLink('0323 5551600')).toBe('tel:+923235551600'));
  it('builds a WhatsApp link from a stored number', () => expect(whatsappTo('923235551600', 'Hello')).toBe('https://wa.me/923235551600?text=Hello'));
  it('builds a contact email link', () => expect(mailTo('store@example.com', 'Hello', 'Body')).toBe('mailto:store@example.com?subject=Hello&body=Body'));
  it('formats Pakistani rupee amounts', () => expect(money(16999)).toBe('Rs. 16,999'));
  it('builds shop search params', () => expect(shopSearch('PlayStation', 'Games', 'spiderman', true)).toEqual({
    category: 'PlayStation',
    sub: 'Games',
    q: 'spiderman',
    deals: true,
    from: '',
  }));
  it('marks shop searches that came from Shop by Category', () => expect(shopSearch('PlayStation', '', '', false, SHOP_FROM_CATEGORIES)).toEqual({
    category: 'PlayStation',
    sub: '',
    q: '',
    deals: false,
    from: 'shop-by-category',
  }));
});

describe('Shopping helpers with local fixtures', () => {
  it('filters consoles and matching product name', () =>
    expect(filterProducts('Consoles', 'PlayStation', false, '', sampleProducts).map(p => p.id)).toEqual([1]));
  it('excludes products without an offer when offers are selected', () =>
    expect(filterProducts('All', '', true, '', sampleProducts).map(p => p.id)).toEqual([1, 5, 8]));
  it('totals item quantities', () => expect(cartTotal({ 1: 2, 2: 1 }, sampleProducts)).toBe(396997));
  it('keeps PlayStation games separate from other groups', () =>
    expect(filterProducts('PlayStation', '', false, 'Games', sampleProducts).map(p => p.id)).toEqual([7]));
  it('shows only the selected PlayStation subcategory', () => {
    expect(filterProducts('PlayStation', '', false, 'Consoles', sampleProducts).map(p => p.id)).toEqual([1]);
    expect(filterProducts('PlayStation', '', false, 'Controllers', sampleProducts).map(p => p.id)).toEqual([2]);
    expect(filterProducts('PlayStation', '', false, 'Accessories', sampleProducts).map(p => p.id)).toEqual([8]);
  });
  it('lists every PlayStation product when the subcategory is open', () =>
    expect(filterProducts('PlayStation', '', false, '', sampleProducts).map(p => p.id)).toEqual([1, 2, 7, 8]));
  it('leaves an empty category empty', () =>
    expect(filterProducts('Laptop', '', false, 'Mac', sampleProducts)).toEqual([]));
  it('finds a product by id in the provided source', () =>
    expect(getProduct(2, sampleProducts)?.name).toBe('DualSense Wireless Controller — White'));
  it('lists Vivo and OPPO under Mobiles in the fixture catalog', () =>
    expect(sampleCatalog.find(group => group.name === 'Mobiles')?.subcategories).toEqual([
      'Apple', 'Samsung', 'Mi', 'Vivo', 'OPPO', 'Accessories',
    ]));
  it('lists the gift card brands in the fixture catalog', () =>
    expect(sampleCatalog.find(group => group.name === 'Gift Cards')?.subcategories).toEqual([
      'Apple', 'PlayStation', 'Xbox', 'Nintendo eShop', 'Steam', 'iTunes', 'Roblox',
    ]));
  it('decorates catalog groups with static category images when missing', () => {
    const decorated = decorateCatalog([{ name: 'Nintendo', label: 'Games', subcategories: ['Games'] }]);
    expect(decorated[0]?.image).toBeTruthy();
    const known = decorateCatalog(sampleCatalog);
    expect(['PlayStation', 'Xbox', 'Meta', 'Mobiles', 'Laptop', 'Gift Cards'].every(name =>
      Boolean(known.find(group => group.name === name)?.image),
    )).toBe(true);
  });
});

describe('Product row mapping and detail enrichment', () => {
  it('maps description from a full product row and omits empty ones', () => {
    const withDesc = mapProductRow({
      id: 1,
      name: 'PlayStation 5 Console',
      category: 'Consoles',
      group_name: 'PlayStation',
      subcategory: 'Consoles',
      image_url: '/ps5.jpg',
      price: 189999,
      old_price: null,
      badge: null,
      description: 'Next-gen console with DualSense.',
      stock: 3,
    });
    expect(withDesc.description).toBe('Next-gen console with DualSense.');
    expect(withDesc.stock).toBe(3);

    const slim = mapProductRow({
      id: 2,
      name: 'DualSense',
      category: 'Controllers',
      group_name: 'PlayStation',
      subcategory: 'Controllers',
      image_url: null,
      price: 16999,
      old_price: null,
      badge: null,
      stock: 1,
    });
    expect(slim.description).toBeUndefined();
  });

  it('enriches only the selected product in a slim storefront bundle', () => {
    const bundle: StorefrontBundle = {
      products: sampleProducts,
      catalog: sampleCatalog,
      facts: {
        name: 'GAME PLAY',
        phone: '0323 5551600',
        whatsappNumber: '923235551600',
        address: 'Bahria Town, Lahore',
        closingTime: '11 PM',
      },
      reviews: { rating: 4.8, count: 10 },
    };
    const enriched = withEnrichedProduct(bundle, {
      ...sampleProducts[0],
      description: 'Official PS5 console stocked in Bahria Town.',
    });
    expect(getProduct(1, enriched.products)?.description).toBe('Official PS5 console stocked in Bahria Town.');
    expect(getProduct(2, enriched.products)?.description).toBeUndefined();
    expect(withEnrichedProduct(bundle, null)).toBe(bundle);
  });
});

describe('Placed order WhatsApp text', () => {
  const order = {
    orderNumber: 'GP-00012',
    name: 'Ali Khan',
    phone: '03235551600',
    email: 'ali@example.com',
    address: 'House 1',
    city: 'Lahore',
    details: 'Call on arrival',
    payment: 'cod' as const,
    items: [{ name: 'DualSense Wireless Controller — White', quantity: 2, price: 16999 }],
    total: 33998,
  };

  it('includes the order number, products, quantities, prices and customer details', () => {
    const text = orderWhatsAppText(order);
    expect(text).toContain('Order: GP-00012');
    expect(text).toContain('2 × DualSense Wireless Controller — White (Rs. 16,999) = Rs. 33,998');
    expect(text).toContain('Total: Rs. 33,998');
    expect(text).toContain('Name: Ali Khan');
    expect(text).toContain('Phone: 03235551600');
    expect(text).toContain('Email: ali@example.com');
    expect(text).toContain('Address: House 1');
    expect(text).toContain('City: Lahore');
    expect(text).toContain('Details: Call on arrival');
    expect(text).toContain('Payment: Cash on delivery');
    expect(text).not.toMatch(/\d{13,16}/);
  });

  it('round-trips the last placed order in session storage', () => {
    savePlacedOrder(order);
    expect(loadPlacedOrder()).toEqual(order);
  });
});
