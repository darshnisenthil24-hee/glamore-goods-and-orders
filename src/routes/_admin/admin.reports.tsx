import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Crown, IndianRupee, Layers, ShoppingBag, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { EmptyState, Panel, StatCard } from "@/components/admin-ui";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buildReport, topProducts, type Period } from "@/lib/analytics";
import { categoryLabel, formatPrice } from "@/lib/catalog";
import { adminOrdersQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_admin/admin/reports")({
  head: () => ({ meta: [{ title: "Sales reports | Glamoré dashboard" }, { name: "robots", content: "noindex" }] }),
  component: Reports,
});

const PERIODS: { value: Period; label: string; current: string; previous: string }[] = [
  { value: "day", label: "Daily", current: "today", previous: "yesterday" },
  { value: "week", label: "Weekly", current: "this week", previous: "last week" },
  { value: "month", label: "Monthly", current: "this month", previous: "last month" },
];

const chartConfig = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig;

function Reports() {
  const { data: orders, isPending, isError } = useQuery(adminOrdersQuery);
  const [period, setPeriod] = useState<Period>("week");

  if (isPending) return <p className="text-muted-foreground">Loading sales…</p>;
  if (isError) return <p className="text-destructive">We couldn't load the sales data. Please refresh the page.</p>;

  const meta = PERIODS.find((p) => p.value === period) ?? PERIODS[1]!;
  const report = buildReport(orders, period, new Date());
  const best = topProducts(orders, 5);
  const change = report.revenueChangePct;
  const lastDay = new Date(report.end.getTime() - 86_400_000);
  const rangeLabel =
    period === "day"
      ? format(report.start, "EEEE, d MMM yyyy")
      : `${format(report.start, "d MMM")} – ${format(lastDay, "d MMM yyyy")}`;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <h1 className="text-4xl font-semibold">Sales reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">Calculated from real orders only · {rangeLabel}</p>
        </div>
        <div className="inline-grid grid-cols-3 rounded-full bg-card p-1 text-sm ring-1 ring-border" role="tablist" aria-label="Report period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="tab"
              aria-selected={period === p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                "rounded-full px-4 py-1.5 transition-colors",
                period === p.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="No sales to report yet">
          Reports fill in automatically as customers place orders. Nothing here is estimated or made up, so it stays
          empty until your first real order arrives.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label={`Sales ${meta.current}`}
              value={formatPrice(report.revenue)}
              icon={IndianRupee}
              hint={
                change === null ? (
                  `No sales ${meta.previous} to compare`
                ) : (
                  <span className={cn("inline-flex items-center gap-1", change >= 0 ? "text-success-foreground" : "text-destructive")}>
                    {change >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                    {change >= 0 ? "+" : ""}
                    {change}% vs {meta.previous}
                  </span>
                )
              }
            />
            <StatCard
              label={`Orders ${meta.current}`}
              value={report.orderCount}
              icon={ShoppingBag}
              hint={`${report.previousOrderCount} ${meta.previous}`}
            />
            <StatCard
              label="Best-selling product"
              value={<span className="text-xl">{report.bestProduct?.name ?? "—"}</span>}
              icon={Crown}
              hint={report.bestProduct ? `${report.bestProduct.quantity} sold ${meta.current}` : `No sales ${meta.current}`}
            />
            <StatCard
              label="Most popular category"
              value={<span className="text-xl">{report.topCategory ? categoryLabel(report.topCategory.category) : "—"}</span>}
              icon={Layers}
              hint={report.topCategory ? `${report.topCategory.quantity} items sold` : `No sales ${meta.current}`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title={`Revenue ${meta.current}`} className="lg:col-span-2">
              <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
                <BarChart data={report.chart} margin={{ left: 4, right: 4 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => `₹${v}`} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartContainer>
            </Panel>

            <Panel title={`Compared with ${meta.previous}`}>
              <dl className="space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground first-letter:uppercase">{meta.current}</dt>
                  <dd className="text-right">
                    <span className="block text-lg font-medium tabular-nums">{formatPrice(report.revenue)}</span>
                    <span className="text-xs text-muted-foreground">{report.orderCount} {report.orderCount === 1 ? "order" : "orders"}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <dt className="text-muted-foreground first-letter:uppercase">{meta.previous}</dt>
                  <dd className="text-right">
                    <span className="block text-lg font-medium tabular-nums">{formatPrice(report.previousRevenue)}</span>
                    <span className="text-xs text-muted-foreground">{report.previousOrderCount} {report.previousOrderCount === 1 ? "order" : "orders"}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <dt className="text-muted-foreground">Difference</dt>
                  <dd className="text-lg font-medium tabular-nums">
                    {report.revenue - report.previousRevenue >= 0 ? "+" : "−"}
                    {formatPrice(Math.abs(report.revenue - report.previousRevenue))}
                  </dd>
                </div>
              </dl>
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title={`Product-wise sales ${meta.current}`} className="lg:col-span-2">
              {report.productSales.length === 0 ? (
                <EmptyState title={`No sales ${meta.current}`}>
                  Products sold in this period will be listed here.
                </EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Units sold</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.productSales.map((p) => (
                        <TableRow key={p.name}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell>{categoryLabel(p.category)}</TableCell>
                          <TableCell className="text-right tabular-nums">{p.quantity}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatPrice(p.revenue)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Panel>

            <Panel title="Top 5 best sellers">
              <p className="-mt-2 mb-2 text-xs text-muted-foreground">All time</p>
              <ol className="divide-y divide-border">
                {best.map((p, i) => (
                  <li key={p.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                    <span className="grid size-7 place-items-center rounded-full bg-secondary text-sm font-medium text-primary">
                      {i + 1}
                    </span>
                    <span className="truncate">{p.name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{p.quantity} sold</span>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
