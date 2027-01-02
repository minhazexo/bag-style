import { useEffect } from "react";
import { Icon } from "./Icon";
import StoreLogo from "./StoreLogo";
import { ProductImage } from "./ProductImage";
import { MAX_LINES, stockLimit, totals, type CartLine } from "./cart";
import { money, type Product, type StoreSettings } from "./lib";
import { applyPageMeta } from "./share";
import pairs from "./pairs.json";

export default function PairPage({ slug, products, settings, cart, add, browse, open, viewBag, loading, error }: {
  slug: string;
  products: Product[];
  settings: StoreSettings;
  cart: CartLine[];
  add: (items: Product[]) => void;
  browse: () => void;
  open: (product: Product) => void;
  viewBag: () => void;
  loading: boolean;
  error: string;
}) {
  const pair = pairs.find(entry => entry.slug === slug);
  const items = (pair?.codes ?? []).flatMap(code => products.filter(p => p.sku === code).slice(0, 1));
  const photo = items[0]?.images?.[0];
  useEffect(() => {
    if (pair) applyPageMeta({
      title: pair.title + " | Bag Bari",
      description: pair.description,
      url: window.location.origin + "/pair/" + pair.slug,
      image: new URL(photo || "/favicon.png", window.location.origin).href
    });
  }, [pair, photo]);

  const missing = items.filter(p => !cart.some(line => line.product.id === p.id));
  const full = missing.length + cart.length > MAX_LINES;
  const unavailable = items.some(p => !stockLimit(p));
  const cost = totals(items.map(product => ({ product, quantity: 1 })), settings.shipping_fee, settings.free_shipping_threshold);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <main className="pair-page">
      <header>
        <button className="sf-link" onClick={browse}><Icon name="arrow" size={16}/> All bags</button>
        <StoreLogo name={settings.store_name} onClick={browse} />
        <button className="sf-bag-btn" aria-label="Open bag" onClick={viewBag}><Icon name="bag" size={19}/><b>{count}</b></button>
      </header>
      {loading || error || !pair || items.length !== 2 ? (
        <section className="sf-empty">
          <p>{loading ? "Loading bags…" : error || "This pairing is no longer available."}</p>
          {!loading && <button className="sf-btn" onClick={browse}>Shop all bags</button>}
        </section>
      ) : <section className="pair-layout">
        <div className="pair-title">
          <p className="sf-eyebrow">THE BAG BARI PAIRING</p>
          <h1>{pair.title}</h1>
          <p>{pair.description}</p>
        </div>
        <div className="pair-items">
          {items.map(p => (
            <button key={p.id} onClick={() => open(p)}>
              <ProductImage src={p.images[0] || "/bag-icon.svg"} sizes="(max-width: 850px) 45vw, 340px" alt={p.name} />
              <b>{p.name} · #{p.sku}</b>
              <span>{stockLimit(p) ? money(p.price) : "Sold out"} <Icon name="arrow" size={16}/></span>
            </button>
          ))}
        </div>
        <div className="pair-order">
          {unavailable ? <p>This pair is sold out. Tap an available bag to shop it separately.</p> : <>
            <div className="sf-sum-row total"><span>Both bags</span><strong>{money(cost.subtotal)}</strong></div>
            <p>{cost.shipping ? "Delivery " + money(cost.shipping) : "Free delivery"} · Cash on delivery</p>
            <button className="sf-btn sf-btn-block" onClick={() => full || !missing.length ? viewBag() : add(missing)}>
              <Icon name="bag" size={18}/>
              {full ? "Review full bag" : !missing.length ? "View both in your bag" : missing.length === 1 ? "Add " + missing[0].name : "Add both to bag"}
            </button>
            <small>Tap a photo to see details or order separately. Please confirm availability with the shop.</small>
          </>}
        </div>
      </section>}
    </main>
  );
}
