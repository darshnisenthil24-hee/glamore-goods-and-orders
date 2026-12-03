import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

import { getProduct, listProducts } from "./products.functions";

export type OrderWithItems = Tables<"orders"> & { order_items: Tables<"order_items">[] };

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: () => listProducts(),
  staleTime: 30_000,
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["products", id],
    queryFn: () => getProduct({ data: { id } }),
    staleTime: 30_000,
  });

// The queries below run in the browser as the signed-in person; the database decides what they may see.
export const myOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ["orders", "mine", userId],
    queryFn: async (): Promise<OrderWithItems[]> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw new Error("Could not load your orders");
      return data;
    },
  });

export const orderQuery = (orderNumber: string) =>
  queryOptions({
    queryKey: ["orders", "number", orderNumber],
    queryFn: async (): Promise<OrderWithItems | null> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("order_number", orderNumber)
        .maybeSingle();
      if (error) throw new Error("Could not load this order");
      return data;
    },
  });

export const adminOrdersQuery = queryOptions({
  queryKey: ["admin", "orders"],
  queryFn: async (): Promise<OrderWithItems[]> => {
    const all: OrderWithItems[] = [];
    const page = 500;
    for (let from = 0; ; from += page) {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false })
        .range(from, from + page - 1);
      if (error) throw new Error("Could not load orders");
      all.push(...data);
      if (data.length < page) break;
    }
    return all;
  },
});

export const adminProductsQuery = queryOptions({
  queryKey: ["admin", "products"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Could not load products");
    return data;
  },
});
