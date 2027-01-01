import type { Category, Product } from "./lib";

export type CartLine = { product: Product; quantity: number };
export const MAX_LINES = 30;

// Mirrors the per-line and cart limits in create_customer_order. Null means untracked.
export function stockLimit(product: Product): number {
  return Math.max(0, Math.min(99, product.stock_quantity ?? 99));
}

export function totals(cart: CartLine[], fee: number, threshold: number) {
  const cents = (amount: number) => Math.round(amount * 100);
  const subtotal = cart.reduce((sum, line) => sum + cents(line.product.price) * line.quantity, 0);
  const shipping = !cart.length || (threshold > 0 && subtotal >= cents(threshold)) ? 0 : cents(fee);
  return { subtotal: subtotal / 100, shipping: shipping / 100, total: (subtotal + shipping) / 100 };
}

/** Read the old full-product format or the new ID-only one. Always use current
 * catalogue prices, names and availability, never a saved product snapshot. */
export function restoreCart(raw: string | null, products: Product[]): CartLine[] {
  let saved: unknown;
  try { saved = JSON.parse(raw ?? "[]"); } catch { return []; }
  if (!Array.isArray(saved)) return [];
  const available = new Map(products.filter(p => p.is_active).map(p => [p.id, p]));
  const cart = new Map<string, CartLine>();
  for (const item of saved) {
    const product = available.get(item?.id ?? item?.product?.id);
    if (!product || !Number.isSafeInteger(item.quantity) || item.quantity <= 0) continue;
    const existing = cart.get(product.id);
    if (!existing && cart.size >= MAX_LINES) continue;
    const quantity = Math.min(stockLimit(product), (existing?.quantity ?? 0) + item.quantity);
    if (quantity) cart.set(product.id, { product, quantity });
  }
  return [...cart.values()];
}

export function readLocal(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function saveLocal(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage blocked or full. */ }
}

export function savedIds(key: string): string[] {
  try {
    const list = JSON.parse(readLocal(key) ?? "[]");
    return Array.isArray(list) ? list.filter(id => typeof id === "string") : [];
  } catch { return []; }
}

export function inCategory(product: Product, category: Category): boolean {
  return product.category_id === category.id || (product.tags || []).some(tag =>
    [category.slug.toLowerCase(), category.name.toLowerCase()].includes(tag.toLowerCase()));
}

export function localDigits(input: string) {
  return input.replace(/[০-৯]/g, digit => String(digit.charCodeAt(0) - 0x09e6));
}

export function validPhone(input: string) {
  return /^\+?\d{8,15}$/.test(localDigits(input).replace(/[\s()-]/g, ""));
}
