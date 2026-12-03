import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchProduct, fetchProducts } from "./products.server";

export const listProducts = createServerFn({ method: "GET" }).handler(async () => fetchProducts());

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().max(64) }).parse(d))
  .handler(async ({ data }) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id)) return null;
    return fetchProduct(data.id);
  });
