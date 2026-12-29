import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Clock3, CreditCard, Gamepad2, Headphones, Heart, MapPin, Menu, MessageCircle, Minus, Phone, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, Star, Trash2, Wallet, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import homeBannerFc27 from '@/assets/home-banner-fc27.webp';
import homeBannerAce from '@/assets/home-banner-ace.webp';
import homeBannerWolverine from '@/assets/home-banner-wolverine.webp';
import homeBannerGta6 from '@/assets/home-banner-gta6.webp';
import giftBannerXbox from '@/assets/gift-banner-xbox.jpg';
import giftBannerApple from '@/assets/gift-banner-apple.jpg';
import giftBannerMix from '@/assets/gift-banner-mix.jpg';
import giftBannerDepot from '@/assets/gift-banner-depot.jpg';
import giftBannerSteam from '@/assets/gift-banner-steam.jpg';
import { HomeShowcases } from '@/components/product-showcase';
import { brandBannerSlides, categoryBrandBanners, type CategoryBannerSlide } from '@/lib/category-banners';
import { brandBannerSlideAt, CATEGORY_BANNER_INTERVAL_MS, pickRandomBannerIndex } from '@/lib/category-banner-sequence';
import { flyToCart } from '@/lib/fly-to-cart';
import { canPayCashOnDelivery, COD_LIMIT, isValidEmail, isValidPhone, type CheckoutPayment } from '@/lib/checkout';
import { ReviewsPanel, ReviewsTab } from '@/components/reviews-panel';
import { createOnlinePayment, giftAmounts, giftBrands, getProduct, loadPaymentAvailability, money, filterProducts, orderWhatsAppText, paymentLabel, phoneLink, savePlacedOrder, shopSearch, SHOP_FROM_CATEGORIES, placeContactMessage, placeEnquiry, whatsappTo, type CatalogGroup, type PlacedOrder, type Product, type StoreFacts } from '@/lib/store';
import type { StorefrontBundle } from '@/lib/storefront-data';
import { useShopping } from '@/components/shopping-context';

export function Brand() { return <Link to="/" className="brand" aria-label="GAME PLAY home"><img src="/favicon.png" alt="" width={52} height={52} /><span className="brand-lockup"><span className="brand-name">GAME PLAY</span><span className="brand-tag">Gaming store</span></span></Link>; }

export function Storefront({
  data,
  page = 'home',
  initialCategory = 'All',
  initialSub = '',
  initialQuery = '',
  initialDeals = false,
  initialFrom = '',
  productId,
}: {
  data: StorefrontBundle;
  page?: 'home' | 'shop' | 'contact' | 'categories' | 'about' | 'product' | 'cart' | 'thanks' | 'pay-success' | 'pay-failed';
  initialCategory?: string;
  initialSub?: string;
  initialQuery?: string;
  initialDeals?: boolean;
  initialFrom?: string;
  productId?: number;
}) {
  const listed = data.products;
  const groups = data.catalog;
  const facts = data.facts;
  const reviewStats = data.reviews;
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSub);
  const [deals, setDeals] = useState(initialDeals);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const {cart, setCart, favorites, setFavorites, wishOnly, setWishOnly} = useShopping();
  const navigate = useNavigate();
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${facts.name} ${facts.address}`)}`;
  const askStore = (text: string) => whatsappTo(facts.whatsappNumber, text);
  useEffect(() => { setCategory(initialCategory); setSubcategory(initialSub); setQuery(initialQuery); setDeals(initialDeals); }, [initialCategory, initialSub, initialQuery, initialDeals]);
  useEffect(() => {
    if (page !== 'shop' || window.location.hash !== '#products') return;
    const target = document.getElementById('products');
    if (!target) return;
    requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth' }));
  }, [page, initialCategory, initialSub]);
  const count = Object.values(cart).reduce((s, n) => s + n, 0);
  const add = (id: number) => { setCart(prev => ({ ...prev, [id]: (prev[id] ?? 0) + 1 })); };
  const toggleFavorite = (id: number) => setFavorites(prev => prev.includes(id) ? prev.filter(n => n !== id) : [...prev, id]);
  const visible = filterProducts(category, query, deals, subcategory, listed).filter(p => !wishOnly || favorites.includes(p.id));
  const gridItems = page === 'home' && !wishOnly ? visible.slice(0, 8) : visible;
  const listedTotal = listed.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0);
  const activeGroup = groups.find(group => group.name === category);
  const detail = page === 'product' && productId != null ? getProduct(productId, listed) : null;
  const hideCategoryFilters = page === 'shop' && initialFrom === SHOP_FROM_CATEGORIES && category !== 'All';
  const categoryPageSearch = (nextCategory: string, nextSub: string, nextQuery: string, nextDeals: boolean) =>
    shopSearch(nextCategory, nextSub, nextQuery, nextDeals, hideCategoryFilters ? SHOP_FROM_CATEGORIES : '');
  const searchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page === 'shop' || page === 'product') navigate({ to: '/shop', search: shopSearch(category, subcategory, query, deals) });
    else if (query.trim()) navigate({ to: '/shop', search: shopSearch('All', '', query, false) });
    if (page !== 'product') document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };
  return <>
    <header className="store-container main-header"><Brand /><form className="search-form" onSubmit={searchSubmit}><input aria-label="Search products" placeholder="Search for consoles, games, accessories..." value={query} onChange={e => setQuery(e.target.value)} /><Button type="submit" variant="shop" size="icon" aria-label="Submit search"><Search /></Button></form><div className="header-actions"><Button variant="ghost" className="header-action px-1" title="Wishlist" onClick={() => { setWishOnly(!wishOnly); if (page !== 'home' && page !== 'shop') navigate({ to: '/shop', search: shopSearch() }); else document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}><span className="cart-icon"><Heart size={23} className={wishOnly ? 'text-success' : ''} />{favorites.length > 0 && <span className="count-badge">{favorites.length}</span>}</span><span className="header-action-text text-xs">Wishlist</span></Button><Button variant="ghost" className={`header-action cart-action px-1${page === 'cart' ? ' text-primary' : ''}`} asChild><Link to="/cart" aria-label={`Open shopping cart, ${count} items`}><span className="cart-icon" data-cart-target><ShoppingCart size={23} />{count > 0 && <span className="count-badge">{count}</span>}</span><span className="header-action-text text-left"><span className="block text-[10px] text-muted-foreground">Shopping cart</span><strong className="text-xs">{money(listedTotal)}</strong></span></Link></Button></div></header>
    <nav className="store-nav"><div className="store-container nav-inner"><Link className={`nav-link${page === 'home' ? ' is-active' : ''}`} to="/">Home</Link><Link className={`nav-link${page === 'shop' ? ' is-active' : ''}`} to="/shop" search={shopSearch()}>Products</Link><div className="nav-categories"><Button variant="ghost" className={`category-menu rounded-none px-0 hover:bg-transparent hover:text-primary${page === 'categories' ? ' text-primary' : ''}`} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Menu /> Categories <ChevronDown className="ml-2" /></Button></div><Link className={`nav-link${page === 'about' ? ' is-active' : ''}`} to="/about">About Us</Link><Link className={`nav-link${page === 'contact' ? ' is-active' : ''}`} to="/contact">Contact Us</Link><div className="nav-extra ml-auto flex shrink-0 items-center gap-3 text-[11px]"><a className="nav-extra-link" href={phoneLink(facts.phone)}><Headphones size={16} /> {facts.phone}</a><a className="nav-whatsapp" href={askStore('Hi GAME PLAY! I would like to ask about your products.')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><MessageCircle size={16} /> WhatsApp</a></div></div>{menuOpen && <><button type="button" className="mega-backdrop" aria-label="Close categories" onClick={() => setMenuOpen(false)} /><div className="mega-menu">{groups.map(group => <div className={`mega-group${openGroup === group.name ? ' is-open' : ''}`} key={group.name}><div className="mega-head"><Link to="/shop" search={shopSearch(group.name)} onClick={() => setMenuOpen(false)}>{group.name}</Link>{group.subcategories.length > 0 && <button type="button" className="mega-toggle" aria-expanded={openGroup === group.name} onClick={() => setOpenGroup(openGroup === group.name ? null : group.name)}><ChevronDown size={16} /></button>}</div><div className="mega-subs">{group.subcategories.map(sub => <Link key={sub} to="/shop" search={shopSearch(group.name, sub)} onClick={() => setMenuOpen(false)}>{sub}</Link>)}</div></div>)}<Link className="mega-all" to="/categories" onClick={() => setMenuOpen(false)}>View all categories</Link></div></>}</nav>
    <main>
      {page === 'home' && <><div className="store-container home-top"><Hero /><Benefits /><section className="section scroll-reveal"><SectionHeading title="Shop by Category" link="Explore all categories" to="/categories" /><div className="category-grid">{groups.map(c => <Link key={c.name} to="/shop" search={shopSearch(c.name, '', '', false, SHOP_FROM_CATEGORIES)} className="category-tile">{c.image ? <img src={c.image} alt="" width={180} height={100} loading="lazy" /> : <span className="catalog-mark">{c.name.slice(0, 1)}</span>}<strong>{c.name}</strong><span>{c.label}</span></Link>)}</div></section><CategoryBannerGrid /></div><HomeShowcases products={listed} /><GiftCards ask={askStore} /><WhatsHot products={listed} /></>}
      {page === 'shop' && category === 'Gift Cards' && <GiftCards subcategory={subcategory} ask={askStore} flush />}{(page === 'home' || page === 'shop') && <section id="products" className="section store-container scroll-reveal">{page === 'shop' && <Breadcrumb category={category} subcategory={subcategory} />}<div className="section-heading"><h2>{wishOnly ? 'Your Wishlist' : page === 'shop' ? deals ? 'Special Offers' : category === 'All' ? 'Products' : subcategory ? `${category} ${subcategory}` : category : 'Featured Products'}</h2>{!hideCategoryFilters && <div className="catalog-tools"><Button variant={category === 'All' && !subcategory ? 'dark' : 'ghost'} size="sm" onClick={() => { if (page === 'shop') { navigate({ to: '/shop', search: shopSearch('All', '', query, deals) }); return; } setCategory('All'); setSubcategory(''); }}>All Products</Button>{groups.map(group => <Button key={group.name} variant={category === group.name ? 'dark' : 'ghost'} size="sm" onClick={() => { if (page === 'shop' || group.name === 'Gift Cards') { navigate({ to: '/shop', search: shopSearch(group.name, '', query, deals) }); return; } setCategory(group.name); setSubcategory(''); }}>{group.name}</Button>)}</div>}</div>{activeGroup && activeGroup.subcategories.length > 0 && <div className="catalog-tools sub-tools">{activeGroup.subcategories.map(sub => <Button key={sub} variant={subcategory === sub ? 'dark' : 'ghost'} size="sm" onClick={() => { const next = subcategory === sub ? '' : sub; if (page === 'shop') { navigate({ to: '/shop', search: categoryPageSearch(category, next, query, deals) }); return; } setSubcategory(next); }}>{sub}</Button>)}</div>}{page === 'shop' && <div className="mb-5 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{visible.length} products</span><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={deals} onChange={e => navigate({ to: '/shop', search: categoryPageSearch(category, subcategory, query, e.target.checked) })} /> Special offers only</label></div>}{wishOnly && <Button size="sm" variant="outline" className="mb-4" onClick={() => setWishOnly(false)}>Show all products <X /></Button>}{gridItems.length ? <div className="product-grid">{gridItems.map(p => <ProductCard key={p.id} product={p} saved={favorites.includes(p.id)} onFavorite={() => toggleFavorite(p.id)} onAdd={() => add(p.id)} />)}</div> : category === 'Gift Cards' ? <GiftSkus brand={subcategory} ask={askStore} /> : <div className="py-16 text-center text-muted-foreground"><Search className="mx-auto mb-4" /><h3 className="font-bold">No products in {subcategory ? `${category} ${subcategory}` : category === 'All' ? 'this view' : category} yet</h3><p className="mx-auto mt-2 max-w-md text-xs">Ask the store what is available, or browse the rest of the catalog.</p><Button variant="link" onClick={() => { setWishOnly(false); if (page === 'shop') { navigate({ to: '/shop', search: shopSearch() }); return; } setQuery(''); setCategory('All'); setSubcategory(''); setDeals(false); }}>Browse all products</Button></div>}<p className="mt-5 text-[10px] text-muted-foreground">Sample catalog & indicative prices. Contact the store to confirm current stock, specifications and pricing.</p>{page === 'home' && <div className="mt-6 text-center"><Button variant="outline" asChild><Link to="/shop" search={shopSearch()}>View All Products <ArrowRight /></Link></Button></div>}</section>}
      {page === 'cart' && <CartPage listed={listed} cart={cart} setCart={setCart} total={listedTotal} />}
      {page === 'thanks' && <ThankYouSection ask={askStore} />}
      {page === 'pay-success' && <PaymentResultSection ask={askStore} kind="success" />}
      {page === 'pay-failed' && <PaymentResultSection ask={askStore} kind="failed" />}
      {page === 'product' && <ProductDetail product={detail} saved={detail ? favorites.includes(detail.id) : false} onFavorite={() => detail && toggleFavorite(detail.id)} onAdd={() => detail && add(detail.id)} ask={askStore} />}
      {page === 'categories' && <CategoryDirectory groups={groups} />}
      {page === 'about' && <AboutSection facts={facts} reviewStats={reviewStats} />}
      {page === 'home' && <div className="store-container"><div className="brand-band"><span>PlayStation.</span><span className="italic">XBOX</span><span>NINTENDO</span><span className="font-sans text-xl">logitech G</span><span>HYPERX</span><span>RAZER</span></div></div>}
      {page !== 'cart' && page !== 'thanks' && <ContactSection full={page === 'contact'} facts={facts} directions={directions} ask={askStore} onOpenReviews={() => setReviewsOpen(true)} reviewStats={reviewStats} />}
    </main>
    <Footer groups={groups} facts={facts} directions={directions} ask={askStore} onOpenReviews={() => setReviewsOpen(true)} />
    {!reviewsOpen && <ReviewsTab onOpen={() => setReviewsOpen(true)} />}
    <Button asChild variant="shop" className="floating-contact" title="Chat with GAME PLAY"><a href={askStore('Hi GAME PLAY! I would like to ask about your products.')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><MessageCircle size={24} /></a></Button>
    <ReviewsPanel open={reviewsOpen} onClose={() => setReviewsOpen(false)} mapsUrl={directions} />
  </>;
}

function CartPage({ listed, cart, setCart, total }: {
  listed: Product[];
  cart: Record<number, number>;
  setCart: Dispatch<SetStateAction<Record<number, number>>>;
  total: number;
}) {
  const navigate = useNavigate();
  const { setLastOrder } = useShopping();
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const codOk = canPayCashOnDelivery(total);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [details, setDetails] = useState('');
  const [payment, setPayment] = useState<CheckoutPayment>('cod');
  const [chosePay, setChosePay] = useState(false);
  const [onlinePay, setOnlinePay] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadPaymentAvailability().then(setOnlinePay).catch(() => setOnlinePay(false));
  }, []);

  useEffect(() => {
    if (!onlinePay && payment === 'card') setPayment(codOk ? 'cod' : 'card');
    if (!codOk && onlinePay) setPayment('card');
    else if (!chosePay && codOk) setPayment('cod');
  }, [codOk, chosePay, onlinePay, payment]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const lines = listed.flatMap(product => {
      const quantity = cart[product.id] ?? 0;
      return quantity > 0 ? [{ product, quantity }] : [];
    });
    if (!lines.length) return;
    if (!name.trim() || !isValidPhone(phone) || !isValidEmail(email) || !address.trim() || !city.trim()) {
      setError('Enter your name, phone, email, address and city.');
      return;
    }
    if (payment === 'cod' && !codOk) {
      setError(`Cash on delivery is only available under ${money(COD_LIMIT)}.`);
      return;
    }
    if (payment === 'card' && !onlinePay) {
      setError('Online payment is unavailable. Choose cash on delivery or contact the store.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const items = lines.map(line => ({ product_id: line.product.id, quantity: line.quantity }));
      const saved = await placeEnquiry({ name: name.trim(), phone: phone.trim(), email: email.trim(), address: address.trim(), city: city.trim(), details: details.trim(), payment_method: payment, items });
      const placed: PlacedOrder = {
        orderNumber: saved.orderNumber,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        details: details.trim(),
        payment,
        items: lines.map(line => ({ name: line.product.name, quantity: line.quantity, price: line.product.price })),
        total,
        checkoutToken: saved.checkoutToken,
      };
      savePlacedOrder(placed);
      setLastOrder(placed);
      if (payment === 'card') {
        const started = await createOnlinePayment(saved.orderNumber, saved.checkoutToken);
        setCart({});
        window.location.href = started.formUrl;
        return;
      }
      setCart({});
      void navigate({ to: '/thank-you' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the order.');
      setBusy(false);
    }
  }

  return (
    <section className="section store-container cart-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Cart</span></nav>
      <div className="section-heading"><h2>Your Cart {count > 0 && <span className="text-muted-foreground">({count})</span>}</h2></div>
      {count === 0 ? (
        <div className="py-20 text-center">
          <ShoppingBag className="mx-auto mb-4 text-muted-foreground" size={40} />
          <h3 className="font-bold">Your next adventure is waiting.</h3>
          <p className="my-3 text-xs text-muted-foreground">Your shopping cart is empty.</p>
          <Button variant="shop" asChild><Link to="/shop" search={shopSearch()}>Continue Shopping <ArrowRight /></Link></Button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-list">
            {listed.filter(product => cart[product.id]).map(product => (
              <div key={product.id} className="cart-row">
                <img src={product.image} alt={product.name} />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">{product.name}</h3>
                  <p className="my-2 text-sm">{money(product.price)}</p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" aria-label={`Decrease ${product.name} quantity`} onClick={() => setCart(prev => ({ ...prev, [product.id]: Math.max(0, (prev[product.id] ?? 0) - 1) }))}><Minus /></Button>
                    <span>{cart[product.id]}</span>
                    <Button variant="outline" size="icon" aria-label={`Increase ${product.name} quantity`} onClick={() => setCart(prev => ({ ...prev, [product.id]: (prev[product.id] ?? 0) + 1 }))}><Plus /></Button>
                  </div>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Remove ${product.name}`} onClick={() => setCart(prev => ({ ...prev, [product.id]: 0 }))}><Trash2 /></Button>
              </div>
            ))}
          </div>
          <aside className="cart-summary">
            <div className="flex justify-between font-bold"><span>Estimated Total</span><span>{money(total)}</span></div>
            <form className="cart-form" onSubmit={event => void submit(event)}>
              <label>Name<input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
              <label>Phone no<input required autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} /></label>
              <label>Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
              <label>Address<input required autoComplete="street-address" value={address} onChange={event => setAddress(event.target.value)} /></label>
              <label>City<input required autoComplete="address-level2" value={city} onChange={event => setCity(event.target.value)} /></label>
              <label>Details (optional)<textarea rows={3} value={details} onChange={event => setDetails(event.target.value)} placeholder="Delivery notes, landmark, preferred time" /></label>
              <fieldset className="cart-pay">
                <legend>Payment</legend>
                {onlinePay && (
                  <label className={`cart-pay-option${payment === 'card' ? ' is-on' : ''}`}>
                    <CreditCard size={16} />
                    <span>Pay Online (Card)</span>
                    <input type="radio" name="payment" checked={payment === 'card'} onChange={() => { setChosePay(true); setPayment('card'); }} />
                  </label>
                )}
                <label className={`cart-pay-option${payment === 'cod' ? ' is-on' : ''}${codOk ? '' : ' is-off'}`}>
                  <Wallet size={16} />
                  <span>Cash on delivery</span>
                  <input type="radio" name="payment" checked={payment === 'cod'} disabled={!codOk} onChange={() => { setChosePay(true); setPayment('cod'); }} />
                </label>
                {!codOk && <p className="cart-pay-note">Cash on delivery is only available under {money(COD_LIMIT)}.</p>}
                {onlinePay && payment === 'card' && <p className="cart-pay-note">You will be redirected to Meezan Bank to enter your card. GAME PLAY never sees or stores the card number.</p>}
              </fieldset>
              {error && <p className="cart-form-error">{error}</p>}
              <Button variant="shop" className="w-full" type="submit" disabled={busy}>{busy ? (payment === 'card' ? 'Redirecting to bank…' : 'Placing order…') : (payment === 'card' ? 'Pay Online' : 'Place order')}</Button>
            </form>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{onlinePay ? 'Cash on delivery stays unpaid until delivery. Card payments are confirmed by Meezan Bank before the order is marked paid.' : 'GAME PLAY confirms stock and the final amount before you pay. Online card payment is currently unavailable.'}</p>
            <Button variant="outline" className="mt-4 w-full" asChild><Link to="/shop" search={shopSearch()}>Continue Shopping</Link></Button>
          </aside>
        </div>
      )}
    </section>
  );
}

function ThankYouSection({ ask }: { ask: (text: string) => string }) {
  const { lastOrder, orderReady } = useShopping();
  return (
    <section className="section store-container thank-you-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Thank You</span></nav>
      <div className="section-heading"><h2>Thank You</h2></div>
      {!orderReady && !lastOrder ? (
        <p className="thank-you-lead">Loading your order…</p>
      ) : lastOrder ? (
        <div className="thank-you-card">
          <p className="thank-you-kicker">Order placed</p>
          <p className="thank-you-lead">Your order <strong>{lastOrder.orderNumber}</strong> is saved. GAME PLAY will confirm stock and the final amount before you pay. No payment is taken on this website.</p>
          <dl className="thank-you-meta">
            <div><dt>Name</dt><dd>{lastOrder.name}</dd></div>
            <div><dt>Phone</dt><dd>{lastOrder.phone}</dd></div>
            <div><dt>Email</dt><dd>{lastOrder.email}</dd></div>
            <div><dt>Address</dt><dd>{lastOrder.address}, {lastOrder.city}</dd></div>
            {lastOrder.details && <div><dt>Details</dt><dd>{lastOrder.details}</dd></div>}
            <div><dt>Payment</dt><dd>{paymentLabel(lastOrder.payment)}</dd></div>
          </dl>
          <ul className="thank-you-lines">
            {lastOrder.items.map((item, index) => (
              <li key={`${item.name}-${index}`}>
                <span>{item.quantity} × {item.name}</span>
                <span>{money(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="thank-you-total"><span>Estimated total</span><strong>{money(lastOrder.total)}</strong></div>
          <div className="thank-you-actions">
            <Button asChild variant="shop" className="thank-you-whatsapp">
              <a href={ask(orderWhatsAppText(lastOrder))} target="_blank" rel="noreferrer"><MessageCircle /> Send Order Details via WhatsApp</a>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/shop" search={shopSearch()}>Continue Shopping</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="py-16 text-center">
          <ShoppingBag className="mx-auto mb-4 text-muted-foreground" size={40} />
          <h3 className="font-bold">No recent order to show.</h3>
          <p className="my-3 text-xs text-muted-foreground">Place an order from your cart, or keep browsing the shop.</p>
          <Button variant="shop" asChild><Link to="/shop" search={shopSearch()}>Continue Shopping <ArrowRight /></Link></Button>
        </div>
      )}
    </section>
  );
}

function PaymentResultSection({ ask, kind }: { ask: (text: string) => string; kind: 'success' | 'failed' }) {
  const { lastOrder, orderReady } = useShopping();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [queryOrder, setQueryOrder] = useState('');
  useEffect(() => {
    setQueryOrder(new URLSearchParams(window.location.search).get('order') || '');
  }, []);
  const orderNumber = queryOrder || lastOrder?.orderNumber || '';
  const paid = kind === 'success';

  async function tryAgain() {
    if (!lastOrder?.checkoutToken || !lastOrder.orderNumber) {
      setError('Place the order again from your cart to retry payment.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const started = await createOnlinePayment(lastOrder.orderNumber, lastOrder.checkoutToken);
      window.location.href = started.formUrl;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not restart payment.');
      setBusy(false);
    }
  }

  return (
    <section className="section store-container thank-you-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>{paid ? 'Payment successful' : 'Payment failed'}</span></nav>
      <div className="section-heading"><h2>{paid ? 'Payment successful' : 'Payment failed'}</h2></div>
      {!orderReady && !orderNumber ? (
        <p className="thank-you-lead">Loading your order…</p>
      ) : (
        <div className="thank-you-card">
          <p className="thank-you-kicker">{paid ? 'Paid' : 'Not paid'}</p>
          <p className="thank-you-lead">
            {orderNumber ? <>Order <strong>{orderNumber}</strong>. </> : null}
            {paid ? 'Meezan Bank confirmed this payment. GAME PLAY will prepare the order.' : 'This payment was not completed. You can try again or contact the store.'}
          </p>
          {lastOrder && lastOrder.orderNumber === orderNumber && (
            <dl className="thank-you-meta">
              <div><dt>Name</dt><dd>{lastOrder.name}</dd></div>
              <div><dt>Payment</dt><dd>{paymentLabel(lastOrder.payment)}</dd></div>
              <div><dt>Status</dt><dd>{paid ? 'Paid' : 'Failed'}</dd></div>
            </dl>
          )}
          {error && <p className="cart-form-error">{error}</p>}
          <div className="thank-you-actions">
            {!paid && <Button variant="shop" disabled={busy} onClick={() => void tryAgain()}>{busy ? 'Redirecting to bank…' : 'Try again'}</Button>}
            {paid && lastOrder && lastOrder.orderNumber === orderNumber && (
              <Button asChild variant="shop" className="thank-you-whatsapp">
                <a href={ask(orderWhatsAppText(lastOrder))} target="_blank" rel="noreferrer"><MessageCircle /> Send Order Details via WhatsApp</a>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link to="/shop" search={shopSearch()}>Continue Shopping</Link>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function SectionHeading({title,link,to}:{title:string;link?:string;to?:'/'|'/categories'|'/about'|'/contact'}) { return <div className="section-heading"><h2>{title}</h2>{link && (to ? <Link className="section-link" to={to}>{link} <ArrowRight size={14} /></Link> : <Link className="section-link" to="/shop" search={shopSearch()}>{link} <ArrowRight size={14} /></Link>)}</div>; }
function Breadcrumb({category,subcategory}:{category:string;subcategory:string}) { return <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span>{category === 'All' ? <span>Products</span> : <Link to="/shop" search={shopSearch()}>Products</Link>}{category !== 'All' && <><span aria-hidden="true">/</span><Link to="/categories">Categories</Link><span aria-hidden="true">/</span>{subcategory ? <Link to="/shop" search={shopSearch(category)}>{category}</Link> : <span>{category}</span>}</>}{subcategory && <><span aria-hidden="true">/</span><span>{subcategory}</span></>}</nav>; }
function CategoryDirectory({ groups }: { groups: CatalogGroup[] }) { return <section className="section store-container"><nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Categories</span></nav><SectionHeading title="Categories" /><div className="catalog-board">{groups.map(group => <article className="catalog-card" key={group.name}>{group.image ? <img src={group.image} alt="" width={180} height={120} /> : <span className="catalog-mark">{group.name.slice(0, 2)}</span>}<div><h3>{group.name}</h3><p>{group.label}</p><Link className="catalog-view" to="/shop" search={shopSearch(group.name)}>View {group.name} products</Link>{group.subcategories.length > 0 && <div className="sub-list">{group.subcategories.map(sub => <Link key={sub} to="/shop" search={shopSearch(group.name, sub)}>{sub}</Link>)}</div>}</div></article>)}</div></section>; }
function AboutSection({ facts, reviewStats }: { facts: StoreFacts; reviewStats: { rating: number; count: number } }) {
  return <section className="section store-container about-page">
    <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>About Us</span></nav>
    <SectionHeading title="About Us" />
    <div className="about-copy">
      <article className="about-block">
        <h3>Get to Know Us</h3>
        <p>{facts.name} has been serving gamers in Lahore with consoles, games, accessories and gift cards. With our Bahria Town store and this online catalogue, our mission is to earn your trust through clear prices, honest advice and friendly support — before, during and after every purchase.</p>
        <p>Competitive pricing matters, but great service matters more. We keep a knowledgeable team ready to help you choose the right setup, confirm stock and make sure you leave happy — whether you shop in person or enquire online.</p>
      </article>
      <article className="about-block">
        <h3>What We Do</h3>
        <p>Our approach is simple: make gaming easy to shop. Find what you need, ask about availability, and get top-tier service from real people who play. We continually improve how we help customers across Pakistan — from PlayStation and Xbox gear to Nintendo, mobiles, laptops and digital gift cards — at fair, sample prices you confirm with the store.</p>
        <p>Visit us at {facts.address}. Rated {reviewStats.rating}/5 from {reviewStats.count} reviews. Store hours close at {facts.closingTime} — call {facts.phone} to confirm today’s opening times.</p>
      </article>
      <article className="about-block">
        <h3>Principles Over Profits</h3>
        <p>We build long-term relationships with players, not one-off sales. That means recommending what actually fits your budget and games — even when a cheaper or different option is the better call. You come first in every recommendation, WhatsApp reply and in-store conversation.</p>
      </article>
      <article className="about-block">
        <h3>What Can We Do For You?</h3>
        <ul className="about-list">
          <li><strong>Customer support.</strong> Ask about stock, editions, gift cards or setup help anytime — by call, WhatsApp or in store. We’re here before, during and after your purchase.</li>
          <li><strong>Fair value.</strong> Sample catalogue prices online; the store confirms the final price so you always know what you’re paying.</li>
          <li><strong>Personal help.</strong> No bots for the important stuff. Our team helps you compare consoles, controllers, games and accessories so you can buy with confidence.</li>
        </ul>
      </article>
      <article className="about-block" id="refund-exchange">
        <h3>Refund &amp; Exchange Policy</h3>
        <p>GAME PLAY accepts refunds and exchanges for eligible purchases made at our physical store in Bahria Town or through online / WhatsApp enquiries completed with the store. Policy highlights:</p>
        <ul className="about-list">
          <li><strong>Store &amp; online.</strong> The same refund and exchange options apply whether you buy in person or complete an order after an online enquiry.</li>
          <li><strong>Contact us first.</strong> Call {facts.phone} or message us on WhatsApp to start a refund or exchange. Bring your receipt, invoice or order details.</li>
          <li><strong>Unused &amp; original condition.</strong> Products should be unused, complete with original packaging, accessories, seals and tags where applicable.</li>
          <li><strong>Time window.</strong> Request a refund or exchange within a reasonable period after purchase (confirm the exact window with the store when you buy).</li>
          <li><strong>Digital gift cards.</strong> Once a digital code or gift card has been revealed, delivered or activated, it generally cannot be refunded or exchanged.</li>
          <li><strong>Faulty items.</strong> Defective products may be exchanged or refunded after the store checks the item. Manufacturer warranty terms may also apply.</li>
          <li><strong>Final say.</strong> Eligibility is confirmed by GAME PLAY staff. Some clearance, opened software or special-order items may be non-returnable — ask before you pay.</li>
        </ul>
      </article>
      <p className="gift-note">Orders on this website are WhatsApp enquiries. Stock, prices and refund or exchange terms are confirmed by the store before you pay.</p>
      <div className="about-actions">
        <Button asChild variant="dark"><Link to="/contact">Contact Us <ArrowRight /></Link></Button>
        <Button asChild variant="outline"><a href={phoneLink(facts.phone)}>Call {facts.phone}</a></Button>
      </div>
    </div>
  </section>;
}
const giftBannerSlides = [
  { image: giftBannerXbox, alt: 'Xbox gift cards', category: 'Gift Cards', sub: 'Xbox', width: 1024, height: 254 },
  { image: giftBannerApple, alt: 'Apple gift cards', category: 'Gift Cards', sub: 'Apple', width: 1024, height: 256 },
  { image: giftBannerMix, alt: 'Gift cards at GAME PLAY', category: 'Gift Cards', width: 1024, height: 256 },
  { image: giftBannerDepot, alt: 'Premium digital gift cards', category: 'Gift Cards', width: 1024, height: 256 },
  { image: giftBannerSteam, alt: 'Steam gift cards', category: 'Gift Cards', sub: 'Steam', width: 1024, height: 256 },
] as const;
function GiftCards({ subcategory = '', flush = false }: { subcategory?: string; ask: (text: string) => string; flush?: boolean }) {
  return <section className={`section store-container gift-section${flush ? ' is-flush' : ''}`} aria-label="Gift Cards">
    <BannerCarousel slides={giftBannerSlides} />
    <SectionHeading title="Gift Cards" />
    <div className="gift-brand-grid">{giftBrands.map(brand => <Link key={brand.name} className={`gift-brand${subcategory === brand.name ? ' is-active' : ''}`} to="/shop" search={shopSearch('Gift Cards', brand.name)} aria-label={`${brand.name} Gift Card`}><img src={brand.image} alt="" />{brand.name === 'Nintendo eShop' && <span className="gift-overlay">Nintendo eShop</span>}</Link>)}</div>
    <p className="gift-note">Sample prices in PKR. GAME PLAY confirms the card and the price on WhatsApp.</p>
  </section>;
}
function GiftSkus({ brand, ask }: { brand: string; ask: (text: string) => string }) {
  const card = giftBrands.find(item => item.name === brand);
  if (!brand || !card) return <p className="py-6 text-sm text-muted-foreground">Choose a gift card brand above to see every card value.</p>;
  return <div className="gift-shop-grid">{giftAmounts.map(amount => <a key={amount} className="gift-sku" href={ask(`Hi GAME PLAY! I would like a ${brand} gift card for ${money(amount)}.`)} target="_blank" rel="noreferrer"><span className="gift-face"><img src={card.image} alt="" /><span className="gift-ribbon">{money(amount)}</span>{brand === 'Nintendo eShop' && <span className="gift-overlay">Nintendo eShop</span>}</span><h3>{brand} Gift Card {money(amount)}</h3><p className="gift-price">{money(amount)}</p><p className="gift-status">Ask the store</p></a>)}</div>;
}
function WhatsHot({ products: picksSource }: { products: Product[] }) {
  const picks = [1, 2, 7].map(id => picksSource.find(p => p.id === id)).filter((p): p is Product => Boolean(p));
  return <section className="section store-container" aria-label="What's Hot"><SectionHeading title="What's Hot" /><div className="hot-grid">{picks.map(p => <article className="hot-card" key={p.id}><p className="hot-kicker">{p.category}</p><h3>{p.name}</h3><img src={p.image} alt={p.name} width={320} height={220} /><Button asChild variant="banner" size="sm" className="hot-pill"><Link to="/shop" search={shopSearch(p.group ?? p.category, p.subcategory ?? '')}>Shop from {money(p.price)}</Link></Button></article>)}</div></section>;
}
type BannerSlide = CategoryBannerSlide & { width?: number; height?: number };
function BannerCarousel({ slides, className = 'hero' }: { slides: readonly BannerSlide[]; className?: string }) {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setSlide(currentSlide => (currentSlide + 1) % slides.length), 3000);
    return () => window.clearTimeout(id);
  }, [slide, slides.length]);
  const current = slides[slide];
  if (!current) return null;
  return <section className={className} aria-roledescription="carousel">{slides.map((item, index) => <img key={item.image} src={item.image} alt="" aria-hidden="true" className={`banner-image${index === slide ? ' is-active' : ''}`} width={item.width ?? 1024} height={item.height ?? 384} fetchPriority={index === 0 ? 'high' : 'low'} />)}<Link className="hero-link" to="/shop" search={shopSearch(current.category, current.sub ?? '')} aria-label={current.alt} /><div className="slide-dots" aria-hidden="true">{slides.map((_, i) => <span key={i} className={`slide-dot ${i === slide ? 'active' : ''}`} />)}</div><div className="slide-arrows"><Button variant="banner" size="icon" aria-label="Previous banner" onClick={() => setSlide((slide + slides.length - 1) % slides.length)}><ChevronLeft /></Button><Button variant="banner" size="icon" aria-label="Next banner" onClick={() => setSlide((slide + 1) % slides.length)}><ChevronRight /></Button></div></section>;
}
function Hero() {
  return <BannerCarousel className="hero home-hero" slides={[
    { image: homeBannerFc27, alt: 'EA Sports FC 27, shop now', category: 'Games', width: 1024, height: 384 },
    { image: homeBannerAce, alt: 'Ace Combat 8, order now', category: 'Games', width: 1024, height: 384 },
    { image: homeBannerWolverine, alt: 'Marvel Wolverine, shop now', category: 'Games', width: 1024, height: 384 },
    { image: homeBannerGta6, alt: 'Grand Theft Auto VI, coming 19 November 2026', category: 'Games', width: 1024, height: 384 },
  ]} />;
}
function CategoryBannerGrid() {
  const navigate = useNavigate();
  const tickRef = useRef(0);
  const [tick, setTick] = useState(0);
  const [randomIndexes, setRandomIndexes] = useState(() => categoryBrandBanners.map(() => 0));
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = tickRef.current + 1;
      tickRef.current = next;
      if (next % 4 === 3) setRandomIndexes(categoryBrandBanners.map(group => pickRandomBannerIndex(group.randomPool.length)));
      setTick(next);
    }, CATEGORY_BANNER_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);
  const openBannerShop = (slide: CategoryBannerSlide) => {
    navigate({
      to: '/shop',
      hash: 'products',
      search: shopSearch(slide.category, slide.sub ?? ''),
    });
  };
  return (
    <section className="section category-banner-section scroll-reveal" aria-label="Featured categories">
      <div className="category-banner-grid">
        {categoryBrandBanners.map((group, slot) => {
          const current = brandBannerSlideAt(group, tick, randomIndexes[slot] ?? 0);
          const slides = brandBannerSlides(group).filter(slide => slide.image === group.console.image || slide.image === group.games.image || slide.image === group.controllers.image || slide.image === current.image);
          return (
            <div key={group.brand} className="category-banner">
              {slides.map((slide, slideIndex) => (
                <img
                  key={slide.image}
                  src={slide.image}
                  alt=""
                  aria-hidden="true"
                  className={`category-banner-image${slide.image === current.image ? ' is-active' : ''}`}
                  width={960}
                  height={360}
                  loading={slot < 2 && slideIndex === 0 ? 'eager' : 'lazy'}
                />
              ))}
              <Link
                className="category-banner-hit"
                to="/shop"
                hash="products"
                search={shopSearch(current.category, current.sub ?? '')}
                aria-label={current.alt}
                onClick={event => {
                  event.preventDefault();
                  openBannerShop(current);
                }}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Benefits() { return <div className="benefits">{[{icon:ShieldCheck,title:'Shop with Confidence',copy:'Quality gaming essentials'},{icon:Gamepad2,title:'Everything Gaming',copy:'Consoles, games & accessories'},{icon:Headphones,title:'Expert Advice',copy:'Real gamers. Real support.'},{icon:MapPin,title:'Visit Our Store',copy:'Bahria Town, Lahore'}].map(b=><div className="benefit" key={b.title}><b.icon /><div><strong>{b.title}</strong><span>{b.copy}</span></div></div>)}</div>; }
function ProductCard({product:p,saved,onFavorite,onAdd}:{product:Product;saved:boolean;onFavorite:()=>void;onAdd:()=>void}) {
  const imageRef = useRef<HTMLImageElement>(null);
  return <article className="product-card">{p.badge && <span className="product-badge">{p.badge}</span>}<Button variant="ghost" size="icon" className={`product-heart${saved ? ' is-saved' : ''}`} aria-label={`${saved?'Remove':'Save'} ${p.name} ${saved?'from':'to'} wishlist`} onClick={onFavorite}><Heart className="product-heart-icon" fill={saved ? 'currentColor' : 'none'} /></Button><Link to="/product/$productId" params={{ productId: String(p.id) }} className="block" aria-label={`View ${p.name}`}><img ref={imageRef} className="product-picture" src={p.image} alt={p.name} width={240} height={180} loading="lazy" /></Link><div className="mt-3"><p className="product-category">{p.group ? `${p.group}${p.subcategory ? ` / ${p.subcategory}` : ''}` : p.category}</p><h3><Link to="/product/$productId" params={{ productId: String(p.id) }} className="text-xs font-bold hover:text-success">{p.name}</Link></h3><div className="price-line"><span className="price">{money(p.price)}</span>{p.oldPrice && <span className="old-price">{money(p.oldPrice)}</span>}</div><Button variant="outline" size="sm" className="w-full" onClick={() => { if (imageRef.current) flyToCart(imageRef.current); onAdd(); }}><Plus size={13} /> Add to Cart</Button></div></article>;
}
function ProductDetail({ product, saved, onFavorite, onAdd, ask }: { product: Product | null; saved: boolean; onFavorite: () => void; onAdd: () => void; ask: (text: string) => string }) {
  const imageRef = useRef<HTMLImageElement>(null);
  if (!product) {
    return <section className="section store-container"><nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/shop" search={shopSearch()}>Products</Link><span aria-hidden="true">/</span><span>Not found</span></nav><div className="py-16 text-center text-muted-foreground"><h2 className="text-2xl font-extrabold text-foreground">Product not found</h2><p className="mx-auto mt-3 max-w-md text-sm">This item is not in the catalog right now. Browse the shop or ask GAME PLAY what is available.</p><Button asChild variant="shop" className="mt-6"><Link to="/shop" search={shopSearch()}>Browse products <ArrowRight /></Link></Button></div></section>;
  }
  const group = product.group ?? product.category;
  const stockKnown = typeof product.stock === 'number' && product.stock > 0;
  const stockLabel = stockKnown ? `${product.stock} left in stock` : 'Stock — ask the store';
  return <section className="section store-container product-detail" aria-label={product.name}>
    <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/shop" search={shopSearch()}>Products</Link><span aria-hidden="true">/</span><Link to="/shop" search={shopSearch(group, product.subcategory ?? '')}>{group}</Link><span aria-hidden="true">/</span><span>{product.name}</span></nav>
    <div className="product-detail-grid">
      <div className="product-detail-media">{product.badge && <span className="product-badge">{product.badge}</span>}<img ref={imageRef} src={product.image} alt={product.name} width={640} height={480} /></div>
      <div className="product-detail-copy">
        <p className="product-category">{product.group ? `${product.group}${product.subcategory ? ` / ${product.subcategory}` : ''}` : product.category}</p>
        <h1>{product.name}</h1>
        <div className="price-line product-detail-price"><span className="price">{money(product.price)}</span>{product.oldPrice && <span className="old-price">{money(product.oldPrice)}</span>}</div>
        <p className={`product-detail-stock${stockKnown ? ' is-available' : ''}`}>{stockLabel}</p>
        {product.description ? <p className="product-detail-desc">{product.description}</p> : <p className="product-detail-desc is-muted">No written description yet. Ask GAME PLAY about available editions, specifications, warranty and the latest price.</p>}
        <ul className="product-detail-facts">
          <li><strong>Category</strong><span>{product.category}</span></li>
          {product.group && <li><strong>Brand</strong><span>{product.group}</span></li>}
          {product.subcategory && <li><strong>Type</strong><span>{product.subcategory}</span></li>}
          <li><strong>Stock left</strong><span>{stockKnown ? product.stock : 'Ask the store'}</span></li>
          <li><strong>Price</strong><span>{money(product.price)}{product.oldPrice ? ` (was ${money(product.oldPrice)})` : ''}</span></li>
        </ul>
        <div className="product-detail-actions">
          <Button variant="shop" onClick={() => { if (imageRef.current) flyToCart(imageRef.current); onAdd(); }}><ShoppingCart /> Add to Cart</Button>
          <Button variant="outline" onClick={onFavorite} className={saved ? 'product-heart is-saved' : ''}><Heart className="product-heart-icon" fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Wishlist'}</Button>
          <Button asChild variant="dark"><a href={ask(`Hi GAME PLAY! I would like to ask about ${product.name} (${money(product.price)}).`)} target="_blank" rel="noreferrer">Ask on WhatsApp <ArrowUpRight /></a></Button>
        </div>
        <p className="gift-note">Sample catalog and indicative prices. GAME PLAY confirms stock, editions and the final price before you pay.</p>
      </div>
    </div>
  </section>;
}
function ContactSection({ full, facts, directions, ask, onOpenReviews, reviewStats }: { full: boolean; facts: StoreFacts; directions: string; ask: (text: string) => string; onOpenReviews: () => void; reviewStats: { rating: number; count: number } }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');
  const buildMessage = () => [
    'Hi GAME PLAY! I have a question from the website.',
    name.trim() ? `Name: ${name.trim()}` : '',
    email.trim() ? `Email: ${email.trim()}` : '',
    phone.trim() ? `Phone: ${phone.trim()}` : '',
    '',
    message.trim() || 'Please get back to me about stock, prices or store details.',
  ].filter(Boolean).join('\n');
  const saveMessage = async () => {
    const text = message.trim();
    if (!text) throw new Error('Write your question first.');
    await placeContactMessage(name.trim(), email.trim(), phone.trim(), text);
  };
  const sendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError('');
    setFormNotice('');
    try {
      await saveMessage();
      setFormNotice('Message saved for GAME PLAY. Opening WhatsApp…');
      window.open(ask(buildMessage()), '_blank', 'noopener,noreferrer');
      setMessage('');
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not save the message.');
    } finally {
      setSending(false);
    }
  };
  const sendEmail = async () => {
    setSending(true);
    setFormError('');
    setFormNotice('');
    try {
      await saveMessage();
      setFormNotice('Message saved for GAME PLAY. The store will reply using the email you provided.');
      setMessage('');
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not save the message.');
    } finally {
      setSending(false);
    }
  };
  const visitBlock = <>
    <SectionHeading title={full ? 'Visit GAME PLAY' : 'Your Local Gaming Destination'} />
    <div className="contact-grid">
      <div>
        <span className="eyebrow text-success">GAME PLAY · LAHORE</span>
        <h3 className="mt-3 text-2xl font-extrabold">Great games. Even better company.</h3>
        <div className="mt-5 flex items-center gap-3">
          <div className="flex gap-0.5 text-rating">{[1, 2, 3, 4, 5].map(s => <Star key={s} size={15} fill="currentColor" />)}</div>
          <strong>{reviewStats.rating}/5</strong>
          <button type="button" className="text-xs text-muted-foreground underline" onClick={onOpenReviews}>{reviewStats.count} customer reviews</button>
        </div>
        <div className="contact-detail"><MapPin /><div><strong>Find us</strong><p>{facts.address}</p></div></div>
        <div className="contact-detail"><Phone /><div><strong>Let's talk gaming</strong><p><a href={phoneLink(facts.phone)}>{facts.phone}</a></p></div></div>
        <div className="contact-detail"><MessageCircle /><div><strong>WhatsApp</strong><p><a href={ask('Hi GAME PLAY!')} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p></div></div>
        <div className="contact-detail"><Clock3 /><div><strong className="text-success">Open · Closes at {facts.closingTime}</strong><p className="text-muted-foreground">Call to confirm today's opening hours.</p></div></div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild variant="dark" size="sm"><a href={directions} target="_blank" rel="noreferrer">Get Directions <ArrowUpRight /></a></Button>
          <Button asChild variant="outline" size="sm"><a href={phoneLink(facts.phone)}>Call the Store <Phone /></a></Button>
          <Button asChild variant="shop" size="sm"><a href={ask('Hi GAME PLAY! I have a question.')} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
        </div>
      </div>
      <iframe title="GAME PLAY location in Bahria Town Lahore" src={`https://maps.google.com/maps?q=${encodeURIComponent(facts.address)}&z=15&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </div>
  </>;
  return <section id="contact" className="section store-container scroll-reveal">
    {full && <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Contact Us</span></nav>
      <div className="contact-form-panel is-first">
        <div className="section-heading"><h2>Send a message</h2></div>
        <p className="contact-form-lead">Ask about stock, prices, gift cards or anything else. Send on WhatsApp for the fastest reply, or save a message for email follow-up.</p>
        <form className="contact-form" onSubmit={event => void sendWhatsApp(event)}>
          <label><span>Name</span><input name="name" autoComplete="name" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} disabled={sending} /></label>
          <label><span>Email</span><input name="email" type="email" autoComplete="email" placeholder="you@email.com" value={email} onChange={e => setEmail(e.target.value)} disabled={sending} /></label>
          <label><span>Phone</span><input name="phone" type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} disabled={sending} /></label>
          <label className="contact-form-message"><span>Your question</span><textarea name="message" rows={5} required placeholder="Ask about a product, gift card, store hours or anything else..." value={message} onChange={e => setMessage(e.target.value)} disabled={sending} /></label>
          <div className="contact-form-actions">
            <Button type="submit" variant="shop" disabled={sending}><MessageCircle /> {sending ? 'Saving…' : 'Send on WhatsApp'}</Button>
            <Button type="button" variant="outline" disabled={sending} onClick={() => void sendEmail()}>Save for email reply</Button>
          </div>
          {formNotice && <p className="contact-form-ok">{formNotice}</p>}
          {formError && <p className="contact-form-error">{formError}</p>}
          <p className="gift-note">Your message is saved in the GAME PLAY admin panel so the store can follow up.</p>
        </form>
      </div>
      <div className="mt-8 border-t border-border pt-6">
        <h3 className="mb-2 text-lg font-bold">Customer Reviews</h3>
        <p className="mb-4 text-sm text-muted-foreground">Rated {reviewStats.rating} out of 5 by {reviewStats.count} Google reviews for GAME PLAY Bahria.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="shop" onClick={onOpenReviews}>Read reviews</Button>
          <Button asChild variant="outline"><a href={directions} target="_blank" rel="noreferrer">Open Google Maps <ArrowUpRight /></a></Button>
        </div>
      </div>
      <div className="contact-visit-last">{visitBlock}</div>
    </>}
    {!full && visitBlock}
  </section>;
}
function Footer({ groups, facts, directions, ask, onOpenReviews }: { groups: CatalogGroup[]; facts: StoreFacts; directions: string; ask: (text: string) => string; onOpenReviews: () => void }) { return <footer className="footer"><div className="store-container footer-grid"><div><Brand /><p className="mt-5 max-w-xs">Your destination for consoles, games and gaming essentials. Built for players. Right here in Lahore.</p><a href={directions} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1">Find our store <ArrowUpRight size={12} /></a></div><div><h3>Shop GAME PLAY</h3>{groups.map(group => <Link className="block" key={group.name} to="/shop" search={shopSearch(group.name)}>{group.name}</Link>)}</div><div><h3>Explore</h3><Link className="block" to="/">Home</Link><Link className="block" to="/shop" search={shopSearch()}>Products</Link><Link className="block" to="/categories">Categories</Link><Link className="block" to="/shop" search={shopSearch('All', '', '', true)}>Special Offers</Link><Link className="block" to="/about">About Us</Link><Link className="block" to="/contact">Contact Us</Link><button type="button" className="block" onClick={onOpenReviews}>Customer Reviews</button></div><div><h3>Get in Touch</h3><p>{facts.address}</p><a className="mt-3 block" href={phoneLink(facts.phone)}>{facts.phone}</a><p>Closes at {facts.closingTime}</p><a className="mt-3 flex items-center gap-2" href={ask('Hi GAME PLAY!')} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Chat on WhatsApp</a></div></div><div className="footer-bottom"><div className="store-container flex flex-wrap justify-between gap-3"><span>© {new Date().getFullYear()} GAME PLAY. All rights reserved.</span><span>Made for the love of gaming.</span></div></div></footer>; }