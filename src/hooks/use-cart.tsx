import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { addItem, cartCount, cartTotal, removeItem, setQuantity, type CartItem } from "@/lib/cart";

const STORAGE_KEY = "glamore-cart-v1";

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  total: number;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQty: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // The cart lives in this browser, so it is read after the page loads.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed as CartItem[]);
      }
    } catch {
      // ignore a corrupted cart
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback<CartContextValue["add"]>(
    (item, quantity = 1) => setItems((prev) => addItem(prev, item, quantity)),
    [],
  );
  const setQty = useCallback((id: string, quantity: number) => setItems((prev) => setQuantity(prev, id, quantity)), []);
  const remove = useCallback((id: string) => setItems((prev) => removeItem(prev, id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ready, count: cartCount(items), total: cartTotal(items), add, setQty, remove, clear }),
    [items, ready, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
