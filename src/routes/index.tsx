import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import heroAsset from "@/assets/media/boutique-hero.jpg.asset.json";
import { ProductCard } from "@/components/product-card";
import { StoreError, StoreNotFound } from "@/components/route-states";
import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type Product } from "@/lib/catalog";
import { productsQuery } from "@/lib/queries";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Glamoré – Accessories Boutique | Hair, Jewellery & Handbags" },
      {
        name: "description",
        content:
          "Discover featured, trending and new fashion accessories at Glamoré: hair accessories, necklaces, earrings, bracelets, rings and handbags.",
      },
      { property: "og:title", content: "Glamoré – Accessories Boutique" },
      {
        property: "og:description",
        content: "Featured, trending and new fashion accessories, delivered with Cash on Delivery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: Index,
  errorComponent: StoreError,
  notFoundComponent: StoreNotFound,
});

function ProductSection({
  title,
  subtitle,
  products,
  tinted = false,
}: {
  title: string;
  subtitle: string;
  products: Product[];
  tinted?: boolean;
}) {
  if (products.length === 0) return null;
  return (
    <section className={tinted ? "bg-gradient-blush" : ""}>
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <h2 className="text-3xl font-semibold sm:text-4xl">{title}</h2>
            <p className="mt-1 text-muted-foreground">{subtitle}</p>
          </div>
          <Link to="/shop" className="inline-flex shrink-0 items-center gap-1 text-sm text-primary hover:underline">
            View all <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Index() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const trending = products.filter((p) => p.is_trending).slice(0, 4);
  const newArrivals = products.slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);

  return (
    <StoreLayout>
      <section className="relative isolate overflow-hidden">
        <img
          src={heroAsset.url}
          alt=""
          fetchPriority="high"
          width={1920}
          height={1088}
          className="absolute inset-0 -z-20 size-full object-cover object-right"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/60 to-background/10 md:via-background/40 md:to-transparent" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:py-28 lg:py-36">
          <div className="max-w-xl">
            <p className="text-sm uppercase tracking-[0.3em] text-primary">Accessories Boutique</p>
            <h1 className="mt-4 text-5xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl">
              Welcome to <span className="italic text-rose-shimmer">Glamoré</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Little luxuries that finish every look: pearls, rose gold and soft satin, picked for the days you want
              to feel your prettiest.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-8 text-base">
                <Link to="/shop">Shop now</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full bg-card/70 px-8 text-base">
                <a href="#categories">Browse categories</a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-14">
        <h2 className="text-center text-3xl font-semibold sm:text-4xl">Shop by category</h2>
        <p className="mt-1 text-center text-muted-foreground">Six collections, one signature style.</p>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to="/shop"
              search={{ category: c.slug }}
              className="group relative block aspect-4/5 overflow-hidden rounded-2xl bg-secondary"
            >
              <img
                src={c.image}
                alt={c.label}
                loading="lazy"
                width={1024}
                height={1280}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/75 to-transparent p-4 pt-12">
                <h3 className="text-xl font-semibold text-background">{c.label}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <ProductSection title="Featured pieces" subtitle="Our favourites this season." products={featured} tinted />
      <ProductSection title="Trending now" subtitle="What everyone is adding to their cart." products={trending} />
      <ProductSection title="New arrivals" subtitle="Fresh in the boutique." products={newArrivals} tinted />
      <ProductSection title="Best sellers" subtitle="Loved again and again." products={bestSellers} />
    </StoreLayout>
  );
}
