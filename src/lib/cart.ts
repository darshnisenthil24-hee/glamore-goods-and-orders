export type CartItem = {
  id: string;
  name: string;
  price: number;
  image: string;
  stock: number;
  quantity: number;
};

function clampQuantity(quantity: number, stock: number): number {
  return Math.max(0, Math.min(Math.floor(quantity), stock));
}

/** Adds a product to the cart; the quantity never exceeds the stock available. */
export function addItem(items: CartItem[], item: Omit<CartItem, "quantity">, quantity = 1): CartItem[] {
  const existing = items.find((i) => i.id === item.id);
  if (existing) {
    return setQuantity(
      items.map((i) => (i.id === item.id ? { ...i, ...item } : i)),
      item.id,
      existing.quantity + quantity,
    );
  }
  const q = clampQuantity(quantity, item.stock);
  return q > 0 ? [...items, { ...item, quantity: q }] : items;
}

/** Sets a line's quantity; zero or less removes the line. */
export function setQuantity(items: CartItem[], id: string, quantity: number): CartItem[] {
  return items
    .map((i) => (i.id === id ? { ...i, quantity: clampQuantity(quantity, i.stock) } : i))
    .filter((i) => i.quantity > 0);
}

export function removeItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((i) => i.id !== id);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export function cartTotal(items: CartItem[]): number {
  return Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;
}
