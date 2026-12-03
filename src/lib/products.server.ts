import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

// Public, read-only client: only products the shop policy exposes to visitors.
function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function fetchProducts() {
  const { data, error } = await publicClient()
    .from("products")
    .select("*")
    .eq("is_available", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    throw new Error("Could not load products");
  }
  return data;
}

export async function fetchProduct(id: string) {
  const { data, error } = await publicClient()
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("is_available", true)
    .maybeSingle();
  if (error) {
    console.error(error);
    throw new Error("Could not load product");
  }
  return data;
}
