import { useEffect, useRef, useState } from "react";
import {
  type Category,
  type Product,
  type StoreSettings,
  money,
  productSkills,
} from "./lib";
import {
  type Navigate,
  productShareMessage,
  productSharePath,
  whatsappShareUrl,
} from "./share";
import { stockLimit } from "./cart";
import { ProductImage } from "./ProductImage";
import { Icon } from "./Icon";

type ProductPageProps = {
  product: Product;
  navigate: Navigate;
  addToCart: (product: Product, quantity?: number, checkout?: boolean) => void;
  openBag: () => void;
  goBack: () => void;
  inBag: number;
  preview: boolean;
  saved: boolean;
  toggleSaved: () => void;
  settings: StoreSettings;
  cartCount: number;
  whatsappConfigured: boolean;
  productWhatsApp: (product: Product, quantity?: number) => string;
  supportWhatsApp: () => string;
  related: Product[];
  categories: Category[];
};

const fallbackImage = "/bag-icon.svg";

export default function ProductPage({
  product,
  navigate,
  addToCart, openBag, goBack, inBag, preview, saved, toggleSaved,
  settings,
  cartCount,
  whatsappConfigured,
  productWhatsApp,
  supportWhatsApp,
  related,
  categories,
}: ProductPageProps) {
  const primary = useRef<HTMLButtonElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    if (!primary.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting));
    observer.observe(primary.current);
    return () => observer.disconnect();
  }, []);
  const [requested, setDetailQty] = useState(1);
  const remaining = stockLimit(product) - inBag;
  const detailQty = Math.max(1, Math.min(requested, remaining));
  const atLimit = remaining <= 0;
  const [imageIndex, setImageIndex] = useState(0);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [tab, setTab] = useState<"details" | "skills" | "specs">("details");

  const images = product.images || [];
  const mainImage = images[imageIndex] || images[0] || fallbackImage;
  const sale = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const soldOut = product.stock_quantity === 0;
  const descriptionText = (product.description || product.short_description || "").replace(/^description\s*[:\-–]?\s*/i, "").replace(/^.*?you could use[^:]*:\s*/i, "").trim()
    || "See the product photos and specifications for details.";
  const longDescription = descriptionText.length > 320;
  const skills = productSkills(product);
  const freeShipping = settings.free_shipping_threshold > 0;

  const categoryEntry = categories.find(c => c.id === product.category_id);
  const handleAddToBag = () => atLimit ? openBag() : addToCart(product, detailQty);

  return (
    <div className="sf-product-page">
      <header className="sf-product-page-header">
        <div className="sf-wrap sf-product-page-header-inner">
          <button className="sf-product-page-back" onClick={goBack} aria-label="Back to shop">
            <Icon name="arrow" size={16} /> Back to shop
          </button>
          <div className="sf-product-page-header-meta">
            <span className="sf-product-page-stock">
              {preview ? "Demo product" : product.sku ? "Code #" + product.sku : settings.store_name}
            </span>
            {sale ? (
              <span className="sf-product-page-sale">Sale</span>
            ) : null}
          </div>
          <button className="sf-bag-btn" aria-label="Open bag" onClick={openBag}>
            <Icon name="bag" size={19} /><span>Bag</span><b>{cartCount}</b>
          </button>
        </div>
      </header>

      <div className="sf-product-page-body">
        <div className="sf-wrap">
          <div className="sf-product-page-grid">
            <aside className="sf-product-page-gallery">
              <div className="sf-product-page-main">
                <ProductImage
                  src={mainImage}
                  alt={product.name}
                  sizes="(max-width: 900px) 100vw, 40vw"
                  className="sf-product-page-main-img"
                />
                {images.length > 1 && <span className="sf-product-page-count">{imageIndex + 1} / {images.length}</span>}
                <button className="save-item" aria-label="Save bag" aria-pressed={saved} onClick={toggleSaved}><Icon name="heart"/></button>
                {(images.length > 1) && (
                  <div className="sf-product-page-nav">
                    <button
                      className={imageIndex === 0 ? "sf-product-page-nav-btn disabled" : "sf-product-page-nav-btn"}
                      onClick={() => setImageIndex((i) => (i === 0 ? images.length - 1 : i - 1))}
                      aria-label="Previous image"
                      disabled={imageIndex === 0}
                    >
                      <Icon name="arrow" size={14} />
                    </button>
                    <button
                      className={imageIndex === images.length - 1 ? "sf-product-page-nav-btn disabled" : "sf-product-page-nav-btn"}
                      onClick={() => setImageIndex((i) => (i === images.length - 1 ? 0 : i + 1))}
                      aria-label="Next image"
                      disabled={imageIndex === images.length - 1}
                    >
                      <Icon name="arrow" size={14} />
                    </button>
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="sf-product-page-thumbs">
                  {images.map((image, index) => (
                    <button
                      key={image + index}
                      className={index === imageIndex ? "sf-product-page-thumb active" : "sf-product-page-thumb"}
                      onClick={() => setImageIndex(index)}
                      aria-label={`View image ${index + 1}`}
                    >
                      <ProductImage src={image} alt="" loading="eager" sizes="62px" className="sf-product-page-thumb-img" />
                    </button>
                  ))}
                </div>
              )}
            </aside>

            <div className="sf-product-page-info">
              <div className="sf-product-page-head">
                <p className="sf-eyebrow sf-product-page-cat">
                  {categoryEntry?.name || product.category?.name || "BAG BARI"}
                </p>
                <h1 className="sf-product-page-name">{product.name}</h1>
                {product.sku && <small className="sku">Product code #{product.sku}</small>}
                <div className="sf-product-page-prices">
                  <strong className="sf-product-page-price">{money(product.price)}</strong>
                  {sale ? (
                    <>
                      <span className="sf-product-page-was">{money(Number(product.compare_at_price))}</span>
                      <span className="sf-product-page-save">
                        Save {money(Number(product.compare_at_price) - product.price)}
                      </span>
                    </>
                  ) : null}
                </div>
                <span className={soldOut ? "sf-stock sf-stock-out" : "sf-stock"}>
                  {soldOut ? "Out of stock" : preview ? "Sample only · No orders will be placed" : product.stock_quantity == null ? "Cash on delivery" : product.stock_quantity + " available · Cash on delivery"}
                </span>
              </div>

              <div className="sf-product-page-actions">
                <div className="sf-product-page-qty">
                  <button
                    onClick={() => setDetailQty(detailQty - 1)}
                    aria-label="Decrease quantity"
                    disabled={detailQty === 1 || soldOut}
                  >
                    <Icon name="minus" size={14} />
                  </button>
                  <span>{detailQty}</span>
                  <button
                    onClick={() => setDetailQty(detailQty + 1)}
                    aria-label="Increase quantity"
                    disabled={detailQty >= remaining}
                  >
                    <Icon name="plus" size={14} />
                  </button>
                </div>
                <button
                  ref={primary}
                  className="sf-btn sf-product-page-add"
                  disabled={soldOut}
                  onClick={handleAddToBag}
                >
                  <Icon name="bag" size={17} />
                  {soldOut ? "Out of stock" : atLimit ? "View bag · limit reached" : "Add to bag"}
                </button>
                {whatsappConfigured && !soldOut && <a
                  className="sf-btn sf-btn-wa sf-product-page-wa"
                  data-wa="product_page"
                  href={productWhatsApp(product, detailQty) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="whatsapp" size={18} />
                  <span className="sf-wa-label">Buy on WhatsApp</span>
                </a>}
              </div>

              <div className="sf-product-page-split">
                <button
                  className="sf-btn sf-btn-ghost sf-product-page-buy-now"
                  disabled={soldOut}
                  onClick={() => atLimit ? openBag() : addToCart(product, detailQty, true)}
                >
                  {preview ? "Preview checkout" : atLimit ? "Review bag" : "Buy now · cash on delivery"}
                </button>
                <a
                  className="sf-btn sf-btn-share sf-product-page-share"
                  data-wa="share"
                  href={whatsappShareUrl(productShareMessage(product))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={"Share " + product.name + " on WhatsApp"}
                  title="Share on WhatsApp"
                >
                  <Icon name="whatsapp" size={18} />
                  <span>Share</span>
                </a>
              </div>

              {whatsappConfigured && (
                <a className="sf-product-page-help" data-wa="product_help" href={supportWhatsApp()} target="_blank" rel="noreferrer">
                  <Icon name="whatsapp" size={15} /> Questions about this bag? Chat with us
                </a>
              )}
            </div>
          </div>

          <div className="sf-product-page-trust">
            <div className="sf-trust-item">
              <span className="sf-trust-icon"><Icon name="truck" size={18} /></span>
              <span>{freeShipping ? "Free delivery from " + money(settings.free_shipping_threshold) : "Delivery across Bangladesh"}</span>
            </div>
            <div className="sf-trust-item">
              <span className="sf-trust-icon"><Icon name="shield" size={18} /></span>
              <span>Cash on delivery — pay on arrival</span>
            </div>
            {whatsappConfigured && <div className="sf-trust-item">
              <span className="sf-trust-icon"><Icon name="whatsapp" size={18} /></span>
              <span>Ask us on WhatsApp</span>
            </div>}
          </div>

          <section className="sf-product-page-deep-dive">
            <div className="sf-product-page-tabs">
              <button
                className={tab === "details" ? "sf-tab active" : "sf-tab"}
                onClick={() => setTab("details")}
              >
                Details
              </button>
              {skills.length > 0 && <button
                className={tab === "skills" ? "sf-tab active" : "sf-tab"}
                onClick={() => setTab("skills")}
              >
                Materials & care
              </button>}
              <button
                className={tab === "specs" ? "sf-tab active" : "sf-tab"}
                onClick={() => setTab("specs")}
              >
                Specs
              </button>
            </div>

            {tab === "details" && (
              <div className="sf-product-page-about">
                <h2 className="sf-product-page-about-title">The details</h2>
                <div
                  className={`sf-product-page-about-copy ${descriptionOpen || !longDescription ? "is-open" : ""}`}
                  style={{ whiteSpace: "pre-line" }}
                >{descriptionText}</div>
                {longDescription && (
                  <button className="sf-readmore" onClick={() => setDescriptionOpen((open) => !open)}>
                    {descriptionOpen ? "Show less" : "Read the full description"}
                  </button>
                )}
              </div>
            )}

            {tab === "skills" && (
              <div className="sf-product-page-skills">
                <h2 className="sf-product-page-about-title">Crafted with care</h2>
                <p className="sf-product-page-skills-intro">
                  Everything you need to know about this piece — materials, dimensions, care, and more.
                </p>
                <div className="sf-product-page-skills-grid">
                  {skills.map((skill) => (
                    <div key={skill.label} className="sf-product-page-skill">
                      <div className="sf-product-page-skill-icon">
                        <Icon name={skill.icon} size={20} />
                      </div>
                      <div>
                        <strong>{skill.label}</strong>
                        <span>{skill.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "specs" && (
              <dl className="sf-specs sf-product-page-specs">
                <div><dt>Category</dt><dd>{categoryEntry?.name || product.category?.name || "Bags"}</dd></div>
                {product.sku ? <div><dt>Product code</dt><dd>{product.sku}</dd></div> : null}
                <div><dt>Availability</dt><dd>{soldOut ? "Out of stock" : product.stock_quantity == null ? "Confirm with shop" : product.stock_quantity + " available"}</dd></div>
                <div className="sf-spec-wide"><dt>Delivery</dt><dd>{freeShipping ? "Free delivery from " + money(settings.free_shipping_threshold) : "Delivery across Bangladesh"} · delivery charge {money(settings.shipping_fee)}</dd></div>
                <div className="sf-spec-wide"><dt>Payment</dt><dd>Cash on delivery — pay when the bag arrives</dd></div>
                {product.origin && <div className="sf-spec-wide"><dt>Origin</dt><dd>{product.origin}</dd></div>}
              </dl>
            )}
          </section>

          {related.length > 0 && (
            <section className="sf-product-page-related">
              <h2 className="sf-product-page-related-title">You might also like</h2>
              <div className="sf-product-page-related-grid">
                {related.map(featured => (
                  <article key={featured.id} className="sf-related-card">
                    <ProductImage src={featured.images?.[0] || fallbackImage} alt={featured.name} loading="lazy" sizes="(max-width: 620px) 46vw, 240px" />
                    <span className="sf-related-cat">{featured.category?.name || "BAG BARI"}</span>
                    <h3 className="sf-related-name">{featured.name}</h3>
                    <span className="sf-related-price">{money(featured.price)}</span>
                    <button className="sf-link sf-related-link" onClick={() => navigate(productSharePath(featured))}>
                      View <Icon name="arrow" size={13} />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {showSticky && !atLimit && (
        <div className="sf-sticky-bag">
          <span className="sf-sticky-total">
            <strong>{money(product.price * detailQty)}</strong>
            <small>{detailQty} item{detailQty === 1 ? "" : "s"}</small>
          </span>
          <button className="sf-btn sf-btn-block sf-sticky-add" onClick={handleAddToBag}>
            <Icon name="bag" size={17} /> Add to bag
          </button>
        </div>
      )}
    </div>
  );
}
