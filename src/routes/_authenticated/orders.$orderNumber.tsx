import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Check } from "lucide-react";

import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { ORDER_STATUSES } from "@/lib/analytics";
import { formatPrice } from "@/lib/catalog";
import { orderQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/orders/$orderNumber")({
  head: ({ params }) => ({
    meta: [
      { title: `Order ${params.orderNumber} | Glamoré` },
      { name: "description", content: "Your Glamoré order confirmation and delivery status." },
      { property: "og:title", content: "Your order | Glamoré" },
      { property: "og:description", content: "Order confirmation and delivery status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderDetail,
});

function OrderDetail() {
  const { orderNumber } = Route.useParams();
  const { data: order, isPending, isError } = useQuery(orderQuery(orderNumber));

  return (
    <StoreLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        {isPending ? (
          <p className="text-muted-foreground">Loading your order…</p>
        ) : isError || !order ? (
          <div className="text-center">
            <h1 className="text-3xl font-semibold">We couldn't find that order</h1>
            <p className="mt-2 text-muted-foreground">Check the order ID, or look in your orders list.</p>
            <Button asChild className="mt-6 rounded-full">
              <Link to="/orders">My orders</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="rounded-3xl bg-gradient-blush p-8 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-gradient-rose text-primary-foreground">
                <Check className="size-6" />
              </div>
              <h1 className="mt-4 text-4xl font-semibold">Thank you, your order is confirmed</h1>
              <p className="mt-2 text-muted-foreground">
                Order ID <span className="font-medium text-foreground">{order.order_number}</span> · placed{" "}
                {format(new Date(order.created_at), "d MMM yyyy, h:mm a")}
              </p>
            </div>

            <section className="mt-6 rounded-2xl border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold">Order status</h2>
              <ol className="mt-5 grid grid-cols-5 gap-1">
                {ORDER_STATUSES.map((status, i) => {
                  const reached = i <= ORDER_STATUSES.indexOf(order.status as (typeof ORDER_STATUSES)[number]);
                  return (
                    <li key={status} className="text-center" aria-current={status === order.status ? "step" : undefined}>
                      <div className={cn("h-1.5 rounded-full", reached ? "bg-gradient-rose" : "bg-muted")} />
                      <p
                        className={cn(
                          "mt-2 text-xs sm:text-sm",
                          status === order.status ? "font-semibold text-primary" : "text-muted-foreground",
                        )}
                      >
                        {status}
                      </p>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-4 text-sm text-muted-foreground">
                Current status: <span className="font-medium text-foreground">{order.status}</span>
              </p>
            </section>

            <section className="mt-6 rounded-2xl border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold">Items</h2>
              <ul className="mt-4 divide-y divide-border text-sm">
                {order.order_items.map((item) => (
                  <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5">
                    <span className="truncate">
                      {item.product_name} <span className="text-muted-foreground">× {item.quantity}</span>
                    </span>
                    <span className="tabular-nums">{formatPrice(item.unit_price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-border pt-4 text-lg font-medium">
                <span>Total (Cash on Delivery)</span>
                <span className="tabular-nums text-primary">{formatPrice(order.total)}</span>
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold">Delivery to</h2>
              <p className="mt-3 font-medium">{order.customer_name}</p>
              <p className="text-sm text-muted-foreground">{order.phone}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{order.address}</p>
            </section>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/orders">All my orders</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link to="/shop">Continue shopping</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </StoreLayout>
  );
}
