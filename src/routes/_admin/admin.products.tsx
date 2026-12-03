import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/admin-ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, categoryLabel, formatPrice, LOW_STOCK_THRESHOLD, type Product } from "@/lib/catalog";
import { adminProductsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_admin/admin/products")({
  head: () => ({ meta: [{ title: "Products | Glamoré dashboard" }, { name: "robots", content: "noindex" }] }),
  component: AdminProducts,
});

type Draft = {
  id: string | null;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  price: string;
  stock: string;
  images: string[];
  is_available: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_best_seller: boolean;
};

const EMPTY: Draft = {
  id: null,
  name: "",
  category: "hair",
  subcategory: "",
  description: "",
  price: "",
  stock: "0",
  images: [],
  is_available: true,
  is_featured: false,
  is_trending: false,
  is_best_seller: false,
};

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

function StockInput({ product, onSave }: { product: Product; onSave: (stock: number) => void }) {
  const [value, setValue] = useState(String(product.stock));
  const commit = () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) {
      setValue(String(product.stock));
      toast.error("Stock must be a whole number, 0 or more.");
      return;
    }
    if (n !== product.stock) onSave(n);
  };
  return (
    <Input
      type="number"
      min={0}
      step={1}
      value={value}
      aria-label={`Stock for ${product.name}`}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="h-8 w-20"
    />
  );
}

function AdminProducts() {
  const queryClient = useQueryClient();
  const { data: products, isPending, isError } = useQuery(adminProductsQuery);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    await queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const quickUpdate = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { stock?: number; is_available?: boolean } }) => {
      const { error } = await supabase.from("products").update(patch).eq("id", id);
      if (error) throw new Error("Could not save the change");
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const row = {
        name: d.name.trim(),
        category: d.category,
        subcategory: d.subcategory.trim(),
        description: d.description.trim(),
        price: Number(d.price),
        stock: Number(d.stock),
        images: d.images,
        is_available: d.is_available,
        is_featured: d.is_featured,
        is_trending: d.is_trending,
        is_best_seller: d.is_best_seller,
      };
      const { error } = d.id
        ? await supabase.from("products").update(row).eq("id", d.id)
        : await supabase.from("products").insert(row);
      if (error) throw new Error("Could not save the product");
    },
    onSuccess: async () => {
      await refresh();
      setDraft(null);
      toast.success("Product saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw new Error("Could not delete the product");
    },
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      toast.success("Product deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const uploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image.`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 5 MB.`);
          continue;
        }
        const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase() : "";
        const path = `${crypto.randomUUID()}${ext.replace(/[^.a-z0-9]/g, "")}`;
        const bucket = supabase.storage.from("product-images");
        const { error } = await bucket.upload(path, file, { contentType: file.type });
        if (error) {
          toast.error(`Could not upload ${file.name}.`);
          continue;
        }
        const { data, error: urlError } = await bucket.createSignedUrl(path, TEN_YEARS);
        if (urlError || !data) {
          toast.error(`Could not prepare ${file.name}.`);
          continue;
        }
        urls.push(data.signedUrl);
      }
      if (urls.length > 0) setDraft((d) => (d ? { ...d, images: [...d.images, ...urls] } : d));
    } finally {
      setUploading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const price = Number(draft.price);
    const stock = Number(draft.stock);
    if (draft.name.trim().length < 2) return void toast.error("Please enter a product name.");
    if (!draft.price || !Number.isFinite(price) || price < 0) return void toast.error("Please enter a valid price.");
    if (!Number.isInteger(stock) || stock < 0) return void toast.error("Stock must be a whole number, 0 or more.");
    if (draft.images.length === 0) return void toast.error("Please add at least one photo.");
    save.mutate(draft);
  };

  if (isPending) return <p className="text-muted-foreground">Loading products…</p>;
  if (isError) return <p className="text-destructive">We couldn't load the products. Please refresh the page.</p>;

  const types = CATEGORIES.find((c) => c.slug === draft?.category)?.types ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Items marked "Sample" were added to get you started. Edit or delete them as you add your own.
          </p>
        </div>
        <Button className="rounded-full" onClick={() => setDraft(EMPTY)}>
          <Plus /> Add product
        </Button>
      </div>

      {products.length === 0 ? (
        <EmptyState title="No products yet">Add your first accessory to open the shop.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Available</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0] ?? ""}
                        alt=""
                        width={48}
                        height={48}
                        loading="lazy"
                        className="size-12 shrink-0 rounded-lg bg-secondary object-cover"
                      />
                      <div className="min-w-40">
                        <p className="font-medium">{p.name}</p>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          {p.subcategory}
                          {p.is_sample && (
                            <span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">Sample</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{categoryLabel(p.category)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatPrice(p.price)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <StockInput
                        key={`${p.id}-${p.stock}`}
                        product={p}
                        onSave={(stock) => quickUpdate.mutate({ id: p.id, patch: { stock } })}
                      />
                      {p.stock <= LOW_STOCK_THRESHOLD && (
                        <span className="whitespace-nowrap rounded-full bg-warning px-2 py-0.5 text-xs text-warning-foreground">
                          {p.stock === 0 ? "Out" : "Low"}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={p.is_available}
                      aria-label={`${p.name} available in shop`}
                      onCheckedChange={(v) => quickUpdate.mutate({ id: p.id, patch: { is_available: v } })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${p.name}`}
                        onClick={() =>
                          setDraft({
                            id: p.id,
                            name: p.name,
                            category: p.category,
                            subcategory: p.subcategory,
                            description: p.description,
                            price: String(p.price),
                            stock: String(p.stock),
                            images: p.images,
                            is_available: p.is_available,
                            is_featured: p.is_featured,
                            is_trending: p.is_trending,
                            is_best_seller: p.is_best_seller,
                          })
                        }
                      >
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={draft !== null} onOpenChange={(v) => !v && setDraft(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          {draft && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{draft.id ? "Edit product" : "Add product"}</DialogTitle>
                <DialogDescription>Photos, details, price and stock for this accessory.</DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label>Photos</Label>
                  <div className="flex flex-wrap gap-2">
                    {draft.images.map((src) => (
                      <div key={src} className="relative size-20 overflow-hidden rounded-lg bg-secondary">
                        <img src={src} alt="" className="size-full object-cover" />
                        <button
                          type="button"
                          aria-label="Remove photo"
                          onClick={() => setDraft({ ...draft, images: draft.images.filter((i) => i !== src) })}
                          className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-foreground/70 text-background"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                    <label className="grid size-20 cursor-pointer place-items-center rounded-lg border border-dashed border-input text-muted-foreground hover:bg-accent">
                      <ImagePlus className="size-5" />
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        aria-label="Upload photos"
                        disabled={uploading}
                        onChange={(e) => {
                          void uploadImages(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {uploading ? "Uploading…" : "Add one or more photos, up to 5 MB each."}
                  </p>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="p-name">Name</Label>
                  <Input id="p-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Category</Label>
                    <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v, subcategory: "" })}>
                      <SelectTrigger className="w-full" aria-label="Category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c.slug} value={c.slug}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Type</Label>
                    <Select
                      value={draft.subcategory || "none"}
                      onValueChange={(v) => setDraft({ ...draft, subcategory: v === "none" ? "" : v })}
                    >
                      <SelectTrigger className="w-full" aria-label="Type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Not set</SelectItem>
                        {types.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="p-desc">Description</Label>
                  <Textarea
                    id="p-desc"
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="p-price">Price (₹)</Label>
                    <Input
                      id="p-price"
                      type="number"
                      min={0}
                      step="0.01"
                      value={draft.price}
                      onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="p-stock">Stock quantity</Label>
                    <Input
                      id="p-stock"
                      type="number"
                      min={0}
                      step={1}
                      value={draft.stock}
                      onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl bg-muted p-4 sm:grid-cols-2">
                  {(
                    [
                      ["is_available", "Available in shop"],
                      ["is_featured", "Featured"],
                      ["is_trending", "Trending"],
                      ["is_best_seller", "Best seller"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-3 text-sm">
                      {label}
                      <Switch checked={draft[key]} onCheckedChange={(v) => setDraft({ ...draft, [key]: v })} />
                    </label>
                  ))}
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={save.isPending || uploading} className="rounded-full px-6">
                    {save.isPending ? "Saving…" : "Save product"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the shop. Past orders that include it are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
