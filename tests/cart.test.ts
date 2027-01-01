import { expect, test } from "bun:test";
import { MAX_LINES, inCategory, localDigits, restoreCart, stockLimit, totals, validPhone } from "../src/cart";
import { formatWhatsAppNumber, getProductOrderMessage, getWhatsAppUrl, productSkills, slugify, type Product } from "../src/lib";

const bag: Product = {
  id: "1", name: "Tote", sku: "582", slug: "tote", price: 1500, is_active: true,
  images: [], featured: true, category_id: "totes", tags: ["Travel"], stock_quantity: 2,
};

test("invalid saved data cannot crash the shop", () => {
  for (const raw of [null, "[]", "{", "{}", '["x",null,{},true]']) {
    expect(restoreCart(raw, [bag])).toEqual([]);
  }
});

test("legacy snapshots use current prices, merge duplicates and respect available stock", () => {
  const raw = JSON.stringify([{ product: { ...bag, price: 1 }, quantity: 1 }, { id: "1", quantity: 2 }]);
  expect(restoreCart(raw, [bag])).toEqual([{ product: bag, quantity: 2 }]);
  expect(restoreCart(raw, [])).toEqual([]);
  expect(restoreCart(raw, [{ ...bag, stock_quantity: 0 }])).toEqual([]);
  expect(restoreCart(raw, [{ ...bag, is_active: false }])).toEqual([]);
});

test("an order only accepts positive integers within the server limits", () => {
  const invalid = [0, 1.5, -2, "5", null, Number.MAX_VALUE].map(quantity => ({ id: bag.id, quantity }));
  expect(restoreCart(JSON.stringify(invalid), [bag])).toEqual([]);
  const list = Array.from({ length: 32 }, (_, i) => ({ ...bag, id: String(i), stock_quantity: null }));
  const restored = restoreCart(JSON.stringify(list.map(({ id }) => ({ id, quantity: 100 }))), list);
  expect(restored.length).toBe(MAX_LINES);
  expect(MAX_LINES).toBe(30);
  expect(restored[0].quantity).toBe(99);
  expect(stockLimit({ ...bag, stock_quantity: 0 })).toBe(0);
});

test("delivery fees, threshold equality and disabled threshold", () => {
  expect(totals([], 80, 3000).total).toBe(0);
  expect(totals([{ product: bag, quantity: 1 }], 80, 3000)).toEqual({ subtotal: 1500, shipping: 80, total: 1580 });
  expect(totals([{ product: bag, quantity: 2 }], 80, 3000)).toEqual({ subtotal: 3000, shipping: 0, total: 3000 });
  expect(totals([{ product: bag, quantity: 2 }], 80, 0).total).toBe(3080);
  expect(totals([{ product: { ...bag, price: 0.1 }, quantity: 3 }], 0.2, 0.3).total).toBe(0.3);
});

test("Bangla search and checkout numbers, plus safe WhatsApp links", () => {
  expect(localDigits("#৫৮২")).toBe("#582");
  expect(validPhone("০১৭১২ ৩৪৫৬৭৮")).toBe(true);
  expect(validPhone("12345678-xx")).toBe(false);
  expect(validPhone("++++++++")).toBe(false);
  expect(formatWhatsAppNumber("০১৭১২ ৩৪৫৬৭৮")).toBe("8801712345678");
  const message = getProductOrderMessage(bag, "Bags & More", 2);
  const url = new URL(getWhatsAppUrl("+880 1712-345678", message));
  expect(url.pathname).toBe("/8801712345678");
  expect(url.searchParams.get("text")).toContain("Product code: 582");
  expect(url.searchParams.get("text")).toContain("Quantity: 2");
});

test("category filters use the category ID or a matching tag", () => {
  expect(inCategory(bag, { id: "totes", name: "Totes", slug: "totes" })).toBe(true);
  expect(inCategory(bag, { id: "other", name: "Travel bags", slug: "travel" })).toBe(true);
  expect(inCategory(bag, { id: "other", name: "Bags", slug: "bags" })).toBe(false);
});

test("Bangla product slugs survive and missing specs stay absent", () => {
  expect(slugify("  আমার ব্যাগ #১২ ")).toBe("আমার-ব্যাগ-১২");
  expect(productSkills(bag)).toEqual([]);
  expect(productSkills({ ...bag, weight: "300 g" }).map(s => s.value)).toEqual(["300 g"]);
});
