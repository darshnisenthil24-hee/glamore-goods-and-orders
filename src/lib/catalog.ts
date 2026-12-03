import type { Tables } from "@/integrations/supabase/types";

import bracelets from "@/assets/media/cat-bracelets.jpg.asset.json";
import earrings from "@/assets/media/cat-earrings.jpg.asset.json";
import hair from "@/assets/media/cat-hair.jpg.asset.json";
import handbags from "@/assets/media/cat-handbags.jpg.asset.json";
import neck from "@/assets/media/neck-choker.jpg.asset.json";
import rings from "@/assets/media/cat-rings.jpg.asset.json";

export type Product = Tables<"products">;

export const CATEGORIES = [
  {
    slug: "hair",
    label: "Hair Accessories",
    blurb: "Hair clips, claw clips, scrunchies, headbands and hair bands.",
    types: ["Hair clips", "Claw clips", "Scrunchies", "Headbands", "Hair bands"],
    image: hair.url,
  },
  {
    slug: "neck",
    label: "Neck Accessories",
    blurb: "Necklaces, chains, pendants and chokers.",
    types: ["Necklaces", "Chains", "Pendants", "Chokers"],
    image: neck.url,
  },
  {
    slug: "earrings",
    label: "Earrings",
    blurb: "Studs, hoops and drop earrings.",
    types: ["Studs", "Hoops", "Drop earrings"],
    image: earrings.url,
  },
  {
    slug: "bracelets",
    label: "Bracelets",
    blurb: "Charm bracelets and bangles.",
    types: ["Charm bracelets", "Bangles"],
    image: bracelets.url,
  },
  {
    slug: "rings",
    label: "Rings",
    blurb: "Fashion rings and adjustable rings.",
    types: ["Fashion rings", "Adjustable rings"],
    image: rings.url,
  },
  {
    slug: "handbags",
    label: "Handbags",
    blurb: "Mini bags, sling bags and purses.",
    types: ["Mini bags", "Sling bags", "Purses"],
    image: handbags.url,
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function categoryLabel(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatPrice(amount: number): string {
  return priceFormatter.format(amount);
}

export const LOW_STOCK_THRESHOLD = 5;

export type ProductFilters = {
  q: string;
  category: string;
  /** 0 means no price limit */
  maxPrice: number;
  sort: string;
};

export function filterProducts<T extends Pick<Product, "name" | "category" | "price" | "rating" | "created_at">>(
  products: T[],
  filters: ProductFilters,
): T[] {
  const q = filters.q.trim().toLowerCase();
  const list = products.filter((p) => {
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (filters.category !== "all" && p.category !== filters.category) return false;
    if (filters.maxPrice > 0 && p.price > filters.maxPrice) return false;
    return true;
  });
  const sorted = [...list];
  switch (filters.sort) {
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      break;
    default:
      sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return sorted;
}
