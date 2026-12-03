import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Banknote, CreditCard } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/hooks/use-cart";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/catalog";
import { checkoutSchema, type CheckoutDetails } from "@/lib/checkout";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | Glamoré" },
      { name: "description", content: "Enter your delivery details and place your Glamoré order." },
      { property: "og:title", content: "Checkout | Glamoré" },
      { property: "og:description", content: "Enter your delivery details and place your order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const { items, ready, total, clear } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CheckoutDetails>({ name: "", phone: "", address: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutDetails, string>>>({});

  const placeOrder = useMutation({
    mutationFn: async (details: CheckoutDetails) => {
      const { data, error } = await supabase.rpc("place_order", {
        _customer_name: details.name,
        _phone: details.phone,
        _address: details.address,
        _items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async (orderNumber) => {
      clear();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
      ]);
      void navigate({ to: "/orders/$orderNumber", params: { orderNumber } });
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      const next: Partial<Record<keyof CheckoutDetails, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "name" || key === "phone" || key === "address") next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    placeOrder.mutate(parsed.data);
  };

  const field = (key: keyof CheckoutDetails) => ({
    value: form[key],
    "aria-invalid": Boolean(errors[key]),
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <StoreLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-4xl font-semibold">Checkout</h1>

        {!ready ? (
          <p className="mt-8 text-muted-foreground">Loading your cart…</p>
        ) : items.length === 0 && !placeOrder.isSuccess ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <h2 className="text-2xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-muted-foreground">Add something to your cart before checking out.</p>
            <Button asChild className="mt-6 rounded-full px-8">
              <Link to="/shop">Shop now</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-border bg-card p-6">
                <h2 className="text-2xl font-semibold">Delivery details</h2>
                <div className="mt-4 grid gap-4">
                  <div className="grid gap-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" autoComplete="name" {...field("name")} />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="phone">Phone number</Label>
                    <Input id="phone" type="tel" autoComplete="tel" inputMode="tel" {...field("phone")} />
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="address">Delivery address</Label>
                    <Textarea id="address" rows={4} autoComplete="street-address" {...field("address")} />
                    {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-card p-6">
                <h2 className="text-2xl font-semibold">Payment</h2>
                <div className="mt-4 grid gap-3" role="radiogroup" aria-label="Payment method">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-primary bg-secondary p-4">
                    <input type="radio" name="payment" defaultChecked className="accent-primary" />
                    <Banknote className="size-5 text-primary" />
                    <span>
                      <span className="block font-medium">Cash on Delivery</span>
                      <span className="block text-sm text-muted-foreground">Pay when your order arrives.</span>
                    </span>
                  </label>
                  <label className="flex items-center gap-3 rounded-xl border border-border p-4 opacity-60">
                    <input type="radio" name="payment" disabled />
                    <CreditCard className="size-5" />
                    <span>
                      <span className="block font-medium">Online payment</span>
                      <span className="block text-sm text-muted-foreground">Coming soon.</span>
                    </span>
                  </label>
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-2xl border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold">Your order</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {items.map((i) => (
                  <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <span className="truncate">
                      {i.name} <span className="text-muted-foreground">× {i.quantity}</span>
                    </span>
                    <span className="tabular-nums">{formatPrice(i.price * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-border pt-4 text-lg font-medium">
                <span>Total</span>
                <span className="tabular-nums text-primary">{formatPrice(total)}</span>
              </div>
              <Button type="submit" size="lg" disabled={placeOrder.isPending} className="mt-6 h-11 w-full rounded-full">
                {placeOrder.isPending ? "Placing your order…" : "Place order"}
              </Button>
            </aside>
          </form>
        )}
      </div>
    </StoreLayout>
  );
}
