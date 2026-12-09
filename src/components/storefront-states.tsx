import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function BrandMark() {
  return (
    <Link to="/" className="brand" aria-label="GAME PLAY home">
      <img src="/favicon.png" alt="" width={52} height={52} />
      <span className="brand-lockup">
        <span className="brand-name">GAME PLAY</span>
        <span className="brand-tag">Gaming store</span>
      </span>
    </Link>
  );
}

function SkeletonTile() {
  return (
    <div className="category-tile" aria-hidden="true">
      <Skeleton className="mb-3 h-[100px] w-full rounded-md" />
      <Skeleton className="mb-2 h-4 w-24" />
      <Skeleton className="h-3 w-32" />
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="product-card" aria-hidden="true">
      <Skeleton className="aspect-square w-full rounded-md" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3 w-1/2" />
      <Skeleton className="mt-3 h-8 w-full" />
    </div>
  );
}

/** Shown while a storefront route loader fetches the API bundle. */
export function StorefrontPending() {
  return (
    <>
      <header className="store-container main-header">
        <BrandMark />
        <Skeleton className="h-10 flex-1 rounded-md" />
        <div className="header-actions flex gap-3">
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-10 w-24" />
        </div>
      </header>
      <nav className="store-nav" aria-busy="true" aria-label="Loading navigation">
        <div className="store-container nav-inner flex flex-wrap gap-4 py-3">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-4 w-16" />)}
        </div>
      </nav>
      <main aria-busy="true" aria-label="Loading storefront">
        <div className="store-container home-top">
          <Skeleton className="mb-6 h-[220px] w-full rounded-lg md:h-[320px]" />
          <section className="section">
            <Skeleton className="mb-4 h-7 w-48" />
            <div className="category-grid">
              {Array.from({ length: 7 }, (_, i) => <SkeletonTile key={i} />)}
            </div>
          </section>
        </div>
        <section id="products" className="section store-container">
          <Skeleton className="mb-5 h-7 w-56" />
          <div className="product-grid">
            {Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)}
          </div>
        </section>
      </main>
    </>
  );
}

/** Shown when a storefront route loader fails — never falls back to sample catalog data. */
export function StorefrontError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : 'Something went wrong while loading the store.';

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <BrandMark />
        <h1 className="mt-8 text-xl font-semibold tracking-tight text-foreground">Store couldn’t load</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            variant="shop"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button variant="outline" asChild>
            <a href="/">Go home</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
