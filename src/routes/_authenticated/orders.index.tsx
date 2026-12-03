import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Package } from "lucide-react";

import { StatusBadge } from "@/components/status-badge";
import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog";
import { myOrdersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/orders/")({
  head: () => ({
    meta: [
      { title: "My orders | Glamoré" },
      { name: "description", content: "See your Glamoré orders and track their status." },
      { property: "og:title", content: "My orders | Glamoré" },
      { property: "og:description", content: "See your orders and track their status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Orders,
});

function Orders() {
  const { userId } = Route.useRouteContext();
  const { data: orders, isPending, isError } = useQuery(myOrdersQuery(userId));

  return (
    <StoreLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-4xl font-semibold">My orders</h1>
        {isPending ? (
          <p className="mt-8 text-muted-foreground">Loading your orders…</p>
        ) : isError ? (
          <p className="mt-8 text-destructive">We couldn't load your orders. Please refresh the page.</p>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <Package className="mx-auto size-10 text-rose-gold" />
            <h2 className="mt-4 text-2xl font-semibold">No orders yet</h2>
            <p className="mt-2 text-muted-foreground">When you place an order it will appear here.</p>
            <Button asChild className="mt-6 rounded-full px-8">
              <Link to="/shop">Shop now</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {orders.map((order) => (
              <li key={order.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{order.order_number}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(order.created_at), "d MMM yyyy, h:mm a")}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <p className="mt-3 truncate text-sm text-muted-foreground">
                  {order.order_items.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-lg font-medium text-primary">{formatPrice(order.total)}</span>
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <Link to="/orders/$orderNumber" params={{ orderNumber: order.order_number }}>
                      View order
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StoreLayout>
  );
}
