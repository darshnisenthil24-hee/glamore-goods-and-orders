import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { AlertTriangle, CheckCircle2, Clock, IndianRupee, Package, ShoppingBag } from "lucide-react";

import { EmptyState, Panel, StatCard } from "@/components/admin-ui";
import { StatusBadge } from "@/components/status-badge";
import { orderSummary, topProducts } from "@/lib/analytics";
import { categoryLabel, formatPrice, LOW_STOCK_THRESHOLD } from "@/lib/catalog";
import { adminOrdersQuery, adminProductsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_admin/admin/")({
  head: () => ({ meta: [{ title: "Dashboard overview | Glamoré" }, { name: "robots", content: "noindex" }] }),
  component: Overview,
});

function Overview() {
  const orders = useQuery(adminOrdersQuery);
  const products = useQuery(adminProductsQuery);

  if (orders.isPending || products.isPending) return <p className="text-muted-foreground">Loading your dashboard…</p>;
  if (orders.isError || products.isError) {
    return <p className="text-destructive">We couldn't load the dashboard. Please refresh the page.</p>;
  }

  const summary = orderSummary(orders.data);
  const lowStock = products.data
    .filter((p) => p.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock);
  const best = topProducts(orders.data, 5);
  const recent = orders.data.slice(0, 5);
  const sampleCount = products.data.filter((p) => p.is_sample).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every figure here is calculated from real customer orders.
          {sampleCount > 0 &&
            ` ${sampleCount} of your products are sample items, marked "Sample" on the Products page.`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Total revenue" value={formatPrice(summary.totalRevenue)} icon={IndianRupee} />
        <StatCard label="Total orders" value={summary.totalOrders} icon={ShoppingBag} />
        <StatCard label="Pending orders" value={summary.pendingOrders} icon={Clock} />
        <StatCard label="Completed orders" value={summary.completedOrders} hint="Delivered" icon={CheckCircle2} />
        <StatCard label="Total products" value={products.data.length} icon={Package} />
        <StatCard
          label="Low-stock products"
          value={lowStock.length}
          hint={`${LOW_STOCK_THRESHOLD} or fewer left`}
          icon={AlertTriangle}
          tone={lowStock.length > 0 ? "warning" : "default"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Stock alerts"
          action={
            <Link to="/admin/products" className="text-sm text-primary hover:underline">
              Manage stock
            </Link>
          }
        >
          {lowStock.length === 0 ? (
            <EmptyState title="Stock looks healthy">No product is running low right now.</EmptyState>
          ) : (
            <ul className="divide-y divide-border" aria-label="Low stock products">
              {lowStock.map((p) => (
                <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{categoryLabel(p.category)}</p>
                  </div>
                  <span
                    className={
                      p.stock === 0
                        ? "rounded-full bg-destructive px-2.5 py-0.5 text-xs font-medium text-destructive-foreground"
                        : "rounded-full bg-warning px-2.5 py-0.5 text-xs font-medium text-warning-foreground"
                    }
                  >
                    {p.stock === 0 ? "Out of stock" : `Only ${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Top 5 best-selling products">
          {best.length === 0 ? (
            <EmptyState title="No sales yet">
              Your best sellers will appear here once customers start ordering.
            </EmptyState>
          ) : (
            <ol className="divide-y divide-border">
              {best.map((p, i) => (
                <li key={p.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                  <span className="grid size-7 place-items-center rounded-full bg-secondary text-sm font-medium text-primary">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.quantity} sold</p>
                  </div>
                  <span className="tabular-nums">{formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent orders"
        action={
          <Link to="/admin/orders" className="text-sm text-primary hover:underline">
            See all orders
          </Link>
        }
      >
        {recent.length === 0 ? (
          <EmptyState title="No orders yet">
            When a customer places an order in the shop, it will show up here straight away.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((o) => (
              <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {o.customer_name} <span className="font-normal text-muted-foreground">· {o.order_number}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{format(new Date(o.created_at), "d MMM, h:mm a")}</p>
                </div>
                <StatusBadge status={o.status} />
                <span className="tabular-nums">{formatPrice(o.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
