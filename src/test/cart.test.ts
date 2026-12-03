import { describe, expect, it } from "vitest";

import { addItem, cartCount, cartTotal, setQuantity } from "@/lib/cart";

const clip = { id: "a", name: "Pearl Cloud Claw Clip", price: 349, image: "", stock: 3 };
const bag = { id: "b", name: "Blush Mini Top-Handle Bag", price: 1899, image: "", stock: 8 };

describe("cart", () => {
  it("calculates the total price automatically from prices and quantities", () => {
    const items = addItem(addItem([], clip, 2), bag, 1);
    expect(cartTotal(items)).toBe(349 * 2 + 1899);
    expect(cartCount(items)).toBe(3);
  });

  it("increases and decreases quantities and updates the total", () => {
    let items = addItem([], clip, 1);
    items = setQuantity(items, "a", 2);
    expect(cartTotal(items)).toBe(698);
    items = setQuantity(items, "a", 1);
    expect(cartTotal(items)).toBe(349);
  });

  it("removes a line when its quantity drops to zero", () => {
    expect(setQuantity(addItem([], clip, 1), "a", 0)).toEqual([]);
  });

  it("never lets a quantity exceed the stock available", () => {
    const items = addItem(addItem([], clip, 2), clip, 5);
    expect(items[0]?.quantity).toBe(3);
  });
});
