import { Link } from "@tanstack/react-router";
import { ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { formatPrice, type Product } from "@/lib/catalog";

export function Rating({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-xs text-muted-foreground">No ratings yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground" aria-label={`Rated ${rating} out of 5`}>
      <Star className="size-3.5 fill-rose-gold text-rose-gold" />
      {rating.toFixed(1)}
    </span>
  );
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const image = product.images[0] ?? "";
  const soldOut = product.stock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-soft">
      <Link
        to="/product/$id"
        params={{ id: product.id }}
        className="relative block aspect-square overflow-hidden bg-secondary"
      >
        {image && (
          <img
            src={image}
            alt={product.name}
            width={1024}
            height={1024}
            loading={priority ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-foreground/80 px-3 py-1 text-xs text-background">
            Sold out
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{product.subcategory}</p>
        <h3 className="text-xl font-semibold leading-tight">
          <Link to="/product/$id" params={{ id: product.id }} className="hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <Rating rating={product.rating} />
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-lg font-medium text-primary">{formatPrice(product.price)}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={soldOut}
            aria-label={`Add ${product.name} to cart`}
            onClick={() => {
              add({ id: product.id, name: product.name, price: product.price, image, stock: product.stock });
              toast.success(`${product.name} added to your cart`);
            }}
          >
            <ShoppingBag /> Add
          </Button>
        </div>
      </div>
    </article>
  );
}
