import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/admin-ui";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { ORDER_STATUSES } from "@/lib/analytics";
import { formatPrice } from "@/lib/catalog";
import { adminOrdersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_admin/admin/orders")({
  head: () => ({ meta: [{ title: "Orders | Glamoré dashboard" }, { name: "robots", content: "noindex" }] }),
  component: AdminOrders,
});

function AdminOrders() {
  const queryClient = useQueryClient();
  const { data: orders, isPending, isError } = useQuery(adminOrdersQuery);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const updateStatus = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: string }) => {
      const { error } = await supabase.from("orders").update({ status: next }).eq("id", id);
      if (error) throw new Error("Could not update the order status");
    },
    onSuccess: async (_d, { next }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(`Order marked as ${next}`);
    },
    onError: (e) => toast.error(e.message),
  });

  if (isPending) return <p className="text-muted-foreground">Loading orders…</p>;
  if (isError) return <p className="text-destructive">We couldn't load the orders. Please refresh the page.</p>;

  const needle = q.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    if (status !== "all" && o.status !== status) return false;
    if (!needle) return true;
    return (
      o.customer_name.toLowerCase().includes(needle) ||
      o.phone.toLowerCase().includes(needle) ||
      o.order_number.toLowerCase().includes(needle)
    );
  });
  const open = orders.find((o) => o.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every customer order, newest first.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by customer, phone or order ID"
            aria-label="Search orders"
            className="h-10 bg-card pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-10 w-full bg-card" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="No orders yet">
          When a customer places an order in the shop, it will appear here with their name, phone number and delivery
          address.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState title="No orders match">Try a different search or status.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <p className="font-medium">{o.order_number}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(o.created_at), "d MMM yyyy, h:mm a")}</p>
                  </TableCell>
                  <TableCell>
                    <p>{o.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{o.phone}</p>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {o.order_items.reduce((s, i) => s + i.quantity, 0)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPrice(o.total)}</TableCell>
                  <TableCell>
                    <StatusBadge status={o.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setOpenId(o.id)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpenId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Order {open.order_number}</DialogTitle>
                <DialogDescription>
                  Placed {format(new Date(open.created_at), "d MMM yyyy, h:mm a")} · Cash on Delivery
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Customer</p>
                  <p className="mt-1 font-medium">{open.customer_name}</p>
                  <p>{open.phone}</p>
                  <p className="mt-1 whitespace-pre-line text-muted-foreground">{open.address}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Products</p>
                  <ul className="mt-1 divide-y divide-border">
                    {open.order_items.map((i) => (
                      <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
                        <span className="truncate">
                          {i.product_name} <span className="text-muted-foreground">× {i.quantity}</span>
                        </span>
                        <span className="tabular-nums">{formatPrice(i.unit_price * i.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-between border-t border-border pt-2 text-base font-medium">
                    <span>Total</span>
                    <span className="tabular-nums text-primary">{formatPrice(open.total)}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Status</p>
                  <Select
                    value={open.status}
                    disabled={updateStatus.isPending}
                    onValueChange={(next) => updateStatus.mutate({ id: open.id, next })}
                  >
                    <SelectTrigger className="mt-1 w-full" aria-label="Order status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
