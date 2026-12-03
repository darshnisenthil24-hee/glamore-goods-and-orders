import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { formatPrice } from "@/lib/catalog";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart | Glamoré" },
      { name: "description", content: "Review the accessories in your Glamoré cart and continue to checkout." },
      { property: "og:title", content: "Your cart | Glamoré" },
      { property: "og:description", content: "Review your cart and continue to checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, ready, total, count, setQty, remove } = useCart();

  return (
    <StoreLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-4xl font-semibold">Your cart</h1>

        {!ready ? (
          <p className="mt-8 text-muted-foreground">Loading your cart…</p>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <ShoppingBag className="mx-auto size-10 text-rose-gold" />
            <h2 className="mt-4 text-2xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-muted-foreground">Find something pretty to put in it.</p>
            <Button asChild className="mt-6 rounded-full px-8">
              <Link to="/shop">Shop now</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {items.map((item) => (
                <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 p-4">
                  <Link to="/product/$id" params={{ id: item.id }} className="shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      width={96}
                      height={96}
                      className="size-24 rounded-xl bg-secondary object-cover"
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <h2 className="truncate text-xl font-semibold">{item.name}</h2>
                      <span className="font-medium tabular-nums">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{formatPrice(item.price)} each</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="inline-flex items-center rounded-full border border-border">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() => setQty(item.id, item.quantity - 1)}
                        >
                          <Minus />
                        </Button>
                        <span className="w-8 text-center text-sm tabular-nums" aria-label={`Quantity of ${item.name}`}>
                          {item.quantity}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          aria-label={`Increase quantity of ${item.name}`}
                          disabled={item.quantity >= item.stock}
                          onClick={() => setQty(item.id, item.quantity + 1)}
                        >
                          <Plus />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => remove(item.id)}
                      >
                        <Trash2 /> Remove
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="h-fit rounded-2xl border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold">Order summary</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Items</dt>
                  <dd className="tabular-nums">{count}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-lg font-medium">
                  <dt>Total</dt>
                  <dd className="tabular-nums text-primary" data-testid="cart-total">
                    {formatPrice(total)}
                  </dd>
                </div>
              </dl>
              <Button asChild size="lg" className="mt-6 h-11 w-full rounded-full">
                <Link to="/checkout">Proceed to checkout</Link>
              </Button>
              <Button asChild variant="ghost" className="mt-2 w-full">
                <Link to="/shop">Continue shopping</Link>
              </Button>
            </aside>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
