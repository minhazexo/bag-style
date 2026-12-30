import { useCallback, useEffect, useMemo, useState } from "react";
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
import { track } from "./analytics";
import { ProductImage } from "./ProductImage";
import { Icon } from "./Icon";

type ProductPageProps = {
  product: Product;
  navigate: Navigate;
  addToCart: (product: Product, quantity?: number) => void;
  settings: StoreSettings;
  cartCount: number;
  whatsappConfigured: boolean;
  productWhatsApp: (product: Product, quantity?: number) => string;
  supportWhatsApp: () => string;
  featured?: Product | null;
  categories: Category[];
};

const fallbackHero = "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1500&q=88";

export default function ProductPage({
  product,
  navigate,
  addToCart,
  settings,
  cartCount,
  whatsappConfigured,
  productWhatsApp,
  supportWhatsApp,
  featured,
  categories,
}: ProductPageProps) {
  const [detailQty, setDetailQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [tab, setTab] = useState<"details" | "skills" | "specs">("details");

  const images = product.images || [];
  const mainImage = images[imageIndex] || images[0] || fallbackHero;
  const sale = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const soldOut = product.stock_quantity === 0;
  const descriptionText = (product.description || "").replace(/^description\s*[:\-–]?\s*/i, "").trim()
    || "A thoughtful everyday favourite, chosen to move with you.";
  const longDescription = descriptionText.length > 320;
  const skills = productSkills(product);
  const freeShipping = settings.free_shipping_threshold > 0;

  const categoryEntry = useMemo(() => categories.find((c) => c.id === product.category_id), [categories, product.category_id]);

  const goBack = useCallback(() => {
    const path = categoryEntry ? `/c/${encodeURIComponent(categoryEntry.slug)}` : "/";
    navigate(path);
  }, [navigate, categoryEntry]);

  const handleAddToBag = useCallback(() => {
    if (soldOut) return;
    addToCart(product, detailQty);
  }, [addToCart, product, detailQty, soldOut]);

  // Preload all product images so thumbnail switches are instant.
  useEffect(() => {
    (images || []).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [images]);

  useCallback(() => {
    track("product_view", {
      product_id: product.id,
      product_slug: product.slug,
      category: product.category?.name || "Uncategorised",
      price: Number(product.price),
    });
  }, [product]);

  return (
    <div className="sf-product-page">
      <header className="sf-product-page-header">
        <div className="sf-wrap sf-product-page-header-inner">
          <button className="sf-product-page-back" onClick={goBack} aria-label="Back to shop">
            <Icon name="arrow" size={16} /> Back to shop
          </button>
          <div className="sf-product-page-header-meta">
            <span className="sf-product-page-stock">
              {soldOut ? "Out of stock" : "In stock · ready to deliver"}
            </span>
            {sale ? (
              <span className="sf-product-page-sale">Sale</span>
            ) : null}
          </div>
          <button className="sf-bag-btn" aria-label="Open bag">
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
                <span className="sf-product-page-count">
                  {imageIndex + 1} / {images.length}
                </span>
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
                  {soldOut ? "Out of stock" : "In stock · cash on delivery"}
                </span>
              </div>

              <div className="sf-product-page-actions">
                <div className="sf-product-page-qty">
                  <button
                    onClick={() => setDetailQty((v) => Math.max(1, v - 1))}
                    aria-label="Decrease quantity"
                    disabled={detailQty === 1 || soldOut}
                  >
                    <Icon name="minus" size={14} />
                  </button>
                  <span>{detailQty}</span>
                  <button
                    onClick={() => setDetailQty((v) => Math.min(99, v + 1))}
                    aria-label="Increase quantity"
                    disabled={detailQty === 99 || soldOut}
                  >
                    <Icon name="plus" size={14} />
                  </button>
                </div>
                <button
                  className="sf-btn sf-product-page-add"
                  disabled={soldOut}
                  onClick={handleAddToBag}
                >
                  <Icon name="bag" size={17} />
                  {soldOut ? "Out of stock" : "Add to bag"}
                </button>
                <a
                  className="sf-btn sf-btn-wa sf-product-page-wa"
                  data-wa="product_page"
                  href={productWhatsApp(product, detailQty) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => { if (!whatsappConfigured) event.preventDefault(); }}
                >
                  <Icon name="whatsapp" size={18} />
                  <span className="sf-wa-label">Buy on WhatsApp</span>
                </a>
              </div>

              <div className="sf-product-page-split">
                <button
                  className="sf-btn sf-btn-ghost sf-product-page-buy-now"
                  disabled={soldOut}
                  onClick={handleAddToBag}
                >
                  Buy now · cash on delivery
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
              <span>{freeShipping ? "Free delivery over " + money(settings.free_shipping_threshold) : "Delivery across Bangladesh"}</span>
            </div>
            <div className="sf-trust-item">
              <span className="sf-trust-icon"><Icon name="shield" size={18} /></span>
              <span>Cash on delivery — pay on arrival</span>
            </div>
            <div className="sf-trust-item">
              <span className="sf-trust-icon"><Icon name="whatsapp" size={18} /></span>
              <span>Real person on WhatsApp</span>
            </div>
          </div>

          <section className="sf-product-page-deep-dive">
            <div className="sf-product-page-tabs">
              <button
                className={tab === "details" ? "sf-tab active" : "sf-tab"}
                onClick={() => setTab("details")}
              >
                Details
              </button>
              <button
                className={tab === "skills" ? "sf-tab active" : "sf-tab"}
                onClick={() => setTab("skills")}
              >
                Deep dive
              </button>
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
                  dangerouslySetInnerHTML={{ __html: descriptionText.replace(/\n/g, "<br />") }}
                />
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
                <div><dt>Availability</dt><dd>{soldOut ? "Out of stock" : "Ready to deliver"}</dd></div>
                <div className="sf-spec-wide"><dt>Delivery</dt><dd>{freeShipping ? "Free delivery over " + money(settings.free_shipping_threshold) : "Delivery across Bangladesh"} · delivery charge {money(settings.shipping_fee)}</dd></div>
                <div className="sf-spec-wide"><dt>Payment</dt><dd>Cash on delivery — pay when the bag arrives</dd></div>
                <div className="sf-spec-wide"><dt>Origin</dt><dd>{skills.find((s) => s.label === "Origin")?.value}</dd></div>
              </dl>
            )}
          </section>

          {featured && (
            <section className="sf-product-page-related">
              <h2 className="sf-product-page-related-title">Goes well with</h2>
              <div className="sf-product-page-related-grid">
                {featured ? (
                  <article key={featured.id} className="sf-related-card">
                    <ProductImage src={featured.images?.[0] || fallbackHero} alt={featured.name} loading="lazy" sizes="(max-width: 620px) 46vw, 240px" />
                    <span className="sf-related-cat">{featured.category?.name || "BAG BARI"}</span>
                    <h3 className="sf-related-name">{featured.name}</h3>
                    <span className="sf-related-price">{money(featured.price)}</span>
                    <button className="sf-link sf-related-link" onClick={() => navigate(productSharePath(featured))}>
                      View <Icon name="arrow" size={13} />
                    </button>
                  </article>
                ) : null}
              </div>
            </section>
          )}
        </div>
      </div>

      {cartCount > 0 && !soldOut && (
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
