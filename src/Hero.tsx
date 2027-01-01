import { useState } from "react";
import { Icon } from "./Icon";
import { ProductImage } from "./ProductImage";
import { DEFAULT_SETTINGS, money, type Product, type StoreSettings } from "./lib";

// A starting selection for the current catalogue. Admin picks always come first.
const styles = ["582", "605", "645", "774"];
export default function Hero({ products, settings, preview, support, open, shop, loading }: {
  products: Product[];
  settings: StoreSettings;
  preview: boolean;
  support: string;
  open: (product: Product) => void;
  shop: () => void;
  loading: boolean;
}) {
  const [position, setPosition] = useState(0);
  const picks = [...new Set([
    ...products.filter(p => p.featured),
    ...styles.map(code => products.find(p => p.sku === code)),
    ...products
  ])].filter((p): p is Product => Boolean(p?.images?.[0])).slice(0, 4);
  const index = position < picks.length ? position : 0;
  const item = picks[index];
  const title = settings.hero_title === DEFAULT_SETTINGS.hero_title
    ? <>Carry your <em>story.</em></> : settings.hero_title;

  return (
    <section className={"sf-hero campaign" + (preview ? " campaign-demo" : "")} aria-label="Featured collection">
      <div className="campaign-inner">
        <div className="campaign-copy">
          <p className="sf-eyebrow">The everyday collection</p>
          <h1>{title}</h1>
          <p className="campaign-intro">{settings.hero_subtitle === DEFAULT_SETTINGS.hero_subtitle
            ? "From morning commutes to weekend escapes. Find a bag that fits your day."
            : settings.hero_subtitle}</p>
          <div className="campaign-actions">
            <button className="sf-btn" onClick={shop}>Shop the collection <Icon name="arrow" size={18}/></button>
            {support && <a className="sf-link" data-wa="hero" href={support} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={18}/> Chat with us</a>}
          </div>
        </div>
        {item ? <div className="campaign-product">
          <button className="campaign-photo" onClick={() => open(item)} aria-label={"Explore " + item.name}>
            <ProductImage key={item.id} src={item.images[0]} alt={item.name} fetchPriority="high" sizes="(max-width: 720px) 100vw, 52vw"/>
          </button>
          <div className="campaign-caption">
            <button onClick={() => open(item)} className="campaign-link" aria-live="polite">
              <strong>{item.name}</strong><span>{money(item.price)}</span><Icon name="arrow" size={17}/>
            </button>
            {!preview && picks.length > 1 && <div className="campaign-controls">
              <button aria-label="Previous featured product" onClick={() => setPosition((index + picks.length - 1) % picks.length)}><Icon name="arrow" size={18}/></button>
              <span>{index + 1} / {picks.length}</span>
              <button aria-label="Next featured product" onClick={() => setPosition((index + 1) % picks.length)}><Icon name="arrow" size={18}/></button>
            </div>}
          </div>
        </div> : <div className="campaign-empty" aria-live="polite">{loading ? "Loading collection…" : "No featured bags available"}</div>}
      </div>
    </section>
  );
}
