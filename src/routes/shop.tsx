import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { StoreError, StoreNotFound } from "@/components/route-states";
import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, filterProducts, formatPrice } from "@/lib/catalog";
import { productsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

type ShopSearch = { q?: string; category?: string; max?: number; sort?: string };

const PRICE_LIMITS = [500, 1000, 1500];

export const Route = createFileRoute("/shop")({
  validateSearch: (s: Record<string, unknown>): ShopSearch => {
    const out: ShopSearch = {};
    const q = s["q"];
    const category = s["category"];
    const max = Number(s["max"]);
    const sort = s["sort"];
    if (typeof q === "string" && q) out.q = q.slice(0, 80);
    if (typeof category === "string" && CATEGORIES.some((c) => c.slug === category)) out.category = category;
    if (Number.isFinite(max) && max > 0) out.max = max;
    if (typeof sort === "string" && ["price-asc", "price-desc", "rating"].includes(sort)) out.sort = sort;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Shop all accessories | Glamoré" },
      {
        name: "description",
        content:
          "Browse Glamoré accessories. Search by name and filter by category and price: hair accessories, necklaces, earrings, bracelets, rings and handbags.",
      },
      { property: "og:title", content: "Shop all accessories | Glamoré" },
      { property: "og:description", content: "Search and filter the full Glamoré accessories collection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: Shop,
  errorComponent: StoreError,
  notFoundComponent: StoreNotFound,
});

function Shop() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const setSearch = (patch: ShopSearch) => {
    const next = { ...search, ...patch };
    const clean: ShopSearch = {};
    if (next.q) clean.q = next.q;
    if (next.category && next.category !== "all") clean.category = next.category;
    if (next.max) clean.max = next.max;
    if (next.sort && next.sort !== "new") clean.sort = next.sort;
    void navigate({ to: ".", search: clean, replace: true });
  };

  const category = search.category ?? "all";
  const active = CATEGORIES.find((c) => c.slug === category);
  const results = filterProducts(products, {
    q: search.q ?? "",
    category,
    maxPrice: search.max ?? 0,
    sort: search.sort ?? "new",
  });
  const filtered = Boolean(search.q || search.category || search.max);

  return (
    <StoreLayout>
      <div className="bg-gradient-blush">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center">
          <h1 className="text-4xl font-semibold sm:text-5xl">{active ? active.label : "Shop all accessories"}</h1>
          <p className="mt-2 text-muted-foreground">
            {active ? active.blurb : "Everything in the boutique, in one place."}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {[{ slug: "all", label: "All" }, ...CATEGORIES].map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setSearch({ category: c.slug })}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                category === c.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-accent",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search.q ?? ""}
              onChange={(e) => setSearch({ q: e.target.value })}
              placeholder="Search by product name"
              aria-label="Search by product name"
              className="h-10 bg-card pl-9"
            />
          </div>
          <Select value={String(search.max ?? 0)} onValueChange={(v) => setSearch({ max: Number(v) })}>
            <SelectTrigger className="h-10 w-full bg-card sm:w-44" aria-label="Filter by price">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Any price</SelectItem>
              {PRICE_LIMITS.map((p) => (
                <SelectItem key={p} value={String(p)}>
                  Up to {formatPrice(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={search.sort ?? "new"} onValueChange={(v) => setSearch({ sort: v })}>
            <SelectTrigger className="h-10 w-full bg-card sm:w-48" aria-label="Sort products">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">Newest first</SelectItem>
              <SelectItem value="price-asc">Price: low to high</SelectItem>
              <SelectItem value="price-desc">Price: high to low</SelectItem>
              <SelectItem value="rating">Top rated</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
          {results.length} {results.length === 1 ? "product" : "products"}
        </p>

        {results.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <h2 className="text-2xl font-semibold">Nothing matches just yet</h2>
            <p className="mt-2 text-muted-foreground">Try a different name, category or price.</p>
            {filtered && (
              <Button variant="outline" className="mt-5" onClick={() => void navigate({ to: ".", search: {} })}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {results.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
