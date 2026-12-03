import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ProductCard, Rating } from "@/components/product-card";
import { StoreError, StoreNotFound } from "@/components/route-states";
import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { categoryLabel, formatPrice, LOW_STOCK_THRESHOLD } from "@/lib/catalog";
import { productQuery, productsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ context, params }) => {
    const [product] = await Promise.all([
      context.queryClient.ensureQueryData(productQuery(params.id)),
      context.queryClient.ensureQueryData(productsQuery),
    ]);
    if (!product) throw notFound();
    return { name: product.name, description: product.description };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.name} | Glamoré` },
            { name: "description", content: loaderData.description.slice(0, 155) },
            { property: "og:title", content: `${loaderData.name} | Glamoré` },
            { property: "og:description", content: loaderData.description.slice(0, 155) },
            { property: "og:type", content: "product" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
        }
      : { meta: [{ title: "Product | Glamoré" }, { name: "robots", content: "noindex" }] },
  component: ProductPage,
  errorComponent: StoreError,
  notFoundComponent: StoreNotFound,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(id));
  const { data: all } = useSuspenseQuery(productsQuery);
  const { add } = useCart();
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  if (!product) return <StoreNotFound />;

  const image = product.images[imageIndex] ?? product.images[0] ?? "";
  const soldOut = product.stock <= 0;
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <nav className="text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link to="/shop" className="hover:text-primary">
            Shop
          </Link>{" "}
          /{" "}
          <Link to="/shop" search={{ category: product.category }} className="hover:text-primary">
            {categoryLabel(product.category)}
          </Link>
        </nav>

        <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
          <div>
            <div className="aspect-square overflow-hidden rounded-3xl bg-secondary">
              {image && (
                <img
                  src={image}
                  alt={product.name}
                  width={1024}
                  height={1024}
                  fetchPriority="high"
                  className="size-full object-cover"
                />
              )}
            </div>
            {product.images.length > 1 && (
              <div className="mt-3 flex gap-3">
                {product.images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setImageIndex(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-pressed={i === imageIndex}
                    className={cn(
                      "size-20 overflow-hidden rounded-xl border-2 bg-secondary",
                      i === imageIndex ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    <img src={src} alt="" width={160} height={160} className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">{product.subcategory}</p>
            <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{product.name}</h1>
            <div className="mt-3">
              <Rating rating={product.rating} />
            </div>
            <p className="mt-5 text-3xl font-medium text-primary">{formatPrice(product.price)}</p>
            <p className="mt-5 leading-relaxed text-muted-foreground">{product.description}</p>

            <p className="mt-6 text-sm">
              {soldOut ? (
                <span className="text-destructive">Sold out</span>
              ) : product.stock <= LOW_STOCK_THRESHOLD ? (
                <span className="text-warning-foreground">Only {product.stock} left</span>
              ) : (
                <span className="text-success-foreground">In stock</span>
              )}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-border bg-card">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus />
                </Button>
                <span className="w-8 text-center tabular-nums" aria-label="Quantity">
                  {quantity}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Increase quantity"
                  disabled={soldOut || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                >
                  <Plus />
                </Button>
              </div>
              <Button
                size="lg"
                className="h-11 rounded-full px-8"
                disabled={soldOut}
                onClick={() => {
                  add(
                    {
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      image: product.images[0] ?? "",
                      stock: product.stock,
                    },
                    quantity,
                  );
                  toast.success(`${product.name} added to your cart`);
                }}
              >
                <ShoppingBag /> Add to cart
              </Button>
            </div>

            <p className="mt-6 inline-flex items-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground">
              <Truck className="size-4" /> Pay with Cash on Delivery when your order arrives.
            </p>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="text-3xl font-semibold">You may also like</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreLayout>
  );
}
