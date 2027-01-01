import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  type Category,
  type Product,
  type StoreSettings,
  getProductOrderMessage,
  getWhatsAppUrl,
  money,
  supabase as client,
  formatWhatsAppNumber
} from "./lib";
import { track as capture } from "./analytics";
import { ProductImage } from "./ProductImage";
import { Icon } from "./Icon";
import ProductPage from "./ProductPage";
import {
  applyCategoryMeta,
  applyHomeMeta,
  applyProductMeta,
  categoryPath,
  productSharePath,
  type Navigate
} from "./share";

import { MAX_LINES, inCategory, localDigits, readLocal, restoreCart, savedIds, saveLocal, stockLimit, totals, validPhone, type CartLine } from "./cart";
import Modal from "./Modal";
import Studio from "./Studio";
import Hero from "./Hero";
import PairPage from "./PairPage";

type OrderReceipt = { id: string; order_number: string; total: number };

const fallbackImage = "/bag-icon.svg";

function ProductCard({
  product,
  whatsappHref,
  saved,
  toggleSaved,
  onOpen,
  onAdd
}: {
  product: Product;
  whatsappHref: string;
  saved: boolean;
  toggleSaved: () => void;
  onOpen: (product: Product) => void;
  onAdd: (product: Product) => void;
}) {
  const sale = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const soldOut = product.stock_quantity === 0;
  return (
    <article className="sf-card">
      <button className="save-item" aria-label={(saved ? "Unsave " : "Save ") + product.name} aria-pressed={saved} onClick={toggleSaved}><Icon name="heart" size={17}/></button>
      <button className="sf-card-media" onClick={() => onOpen(product)} aria-label={"View " + product.name}>
        <ProductImage src={product.images?.[0] || fallbackImage} alt={product.name} loading="lazy" sizes="(max-width: 620px) 46vw, (max-width: 1100px) 31vw, 290px" />
        {sale && !soldOut ? <span className="sf-badge">SALE</span> : null}
        {soldOut ? <span className="sf-badge soft">SOLD OUT</span> : null}
        <span className="sf-quick">View bag <Icon name="arrow" size={15} /></span>
      </button>
      <div className="sf-card-body">
        <span className="sf-card-cat">{product.category?.name || "BAG BARI"}{product.sku ? " · #" + product.sku : ""}</span>
        <h3 className="sf-card-name"><button onClick={() => onOpen(product)}>{product.name}</button></h3>
        <div className="sf-price-row">
          <span className="sf-price">{money(product.price)}</span>
          {sale && !soldOut ? <span className="sf-price-was">{money(Number(product.compare_at_price))}</span> : null}
        </div>
        <span className={soldOut ? "sf-stock out" : "sf-stock"}>
          <span>{soldOut ? "Out of stock" : product.stock_quantity == null ? "Cash on delivery" : product.stock_quantity + " available"}</span>
        </span>
        <div className="sf-card-actions">
          <button className="sf-btn sf-add" disabled={soldOut} onClick={() => onAdd(product)}>
            <Icon name="bag" size={16} /> Add
          </button>
          {whatsappHref && !soldOut ? <a
            className="sf-btn sf-wa"
            data-wa="card"
            href={whatsappHref || undefined}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={16} /> Buy
          </a> : <button className="sf-btn sf-btn-ghost" onClick={() => onOpen(product)}>Details</button>}
        </div>
      </div>
    </article>
  );
}

export default function Storefront({ navigate, initialSlug, initialCategorySlug, demo, pairSlug }: { pairSlug?: string; navigate: Navigate; initialSlug?: string; initialCategorySlug?: string; demo: boolean }) {
  const supabase = demo ? null : client;
  const preview = !supabase;
  const pairing = !preview && pairSlug;
  const cartKey = preview ? "bag-demo-cart" : "bag-style-cart";
  const savedKey = cartKey + "-saved";
  const track: typeof capture = preview ? () => {} : capture;
  const [studio, setStudio] = useState(false);
  const [saved, setSaved] = useState(() => savedIds(savedKey));
  const [onlySaved, setOnlySaved] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [budget, setBudget] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleSaved = (id: string) => setSaved(items => items.includes(id) ? items.filter(x => x !== id) : [...items, id]);
  useEffect(() => saveLocal(savedKey, saved), [savedKey, saved]);
  const [products, setProducts] = useState<Product[]>(supabase ? [] : DEMO_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(supabase ? [] : DEMO_CATEGORIES);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState<CartLine[]>(() => preview ? restoreCart(readLocal(cartKey), DEMO_PRODUCTS) : []);
  const [cartOpen, setCartOpen] = useState(false);
  const selected = initialSlug
    ? products.find(p => p.slug === initialSlug || p.id === initialSlug)
    : undefined;
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [notice, setNotice] = useState("");
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    if (!loading && !loadError) saveLocal(cartKey, cart.map(({ product, quantity }) => ({ id: product.id, quantity })));
  }, [cart, cartKey, loading, loadError]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (initialSlug || loading || !initialCategorySlug) return;
    document.getElementById("collection")?.scrollIntoView({ behavior: "instant" });
  }, [initialCategorySlug, loading, initialSlug]);

  // The phone sticky bar waits until the hero scrolls away so it never covers the hero buttons.
  useEffect(() => {
    const hero = document.querySelector(".sf-hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting), { threshold: 0 });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [selected, pairing]);

  // /p/<slug> links open the matching product, so a forwarded link lands on that bag.
  useEffect(() => {
    if (loading || loadError || !initialSlug || selected) return;
    setNotice("That bag is no longer in the collection. Here is everything else we have.");
    navigate("/", { replace: true });
  }, [initialSlug, loading, loadError, selected, navigate]);

  // /c/<slug> opens that category; any other route shows everything.
  useEffect(() => {
    if (loading || initialSlug) return;
    const match = categories.find((category) => category.slug === initialCategorySlug);
    setActiveCategory(match ? match.id : "all");
  }, [initialCategorySlug, initialSlug, loading, categories]);

  // Keep the document title/preview tags in step with the URL, including on back/forward.
  useEffect(() => {
    if (pairing) return;
    if (selected) return applyProductMeta(selected);
    const activeEntry = categories.find((category) => category.id === activeCategory);
    if (activeEntry && activeCategory !== "all") applyCategoryMeta(activeEntry);
    else applyHomeMeta();
  }, [selected, activeCategory, categories, pairing]);

  // Funnel: which bags get opened.
  useEffect(() => {
    if (!selected) return;
    track("product_view", {
      product_id: selected.id,
      product_slug: selected.slug,
      category: selected.category?.name || "Uncategorised",
      price: Number(selected.price)
    });
  }, [selected?.id]);

  // Funnel: WhatsApp hand-offs, labelled by where the shopper tapped.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest?.('a[href^="https://wa.me/"]');
      if (link) track("whatsapp_click", { source: link.getAttribute("data-wa") || "storefront" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadStore() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [productResult, categoryResult, settingResult] = await Promise.all([
        supabase.from("products").select("*, category:categories(name)").eq("is_active", true).order("created_at", { ascending: false }),
        supabase.from("categories").select("id,name,slug,description,sort_order").order("sort_order", { ascending: true }),
        supabase.from("store_settings").select("key,value")
      ]);
      if (!alive) return;
      if (productResult.error || settingResult.error) setLoadError("We could not load the catalogue. Please refresh in a moment.");
      else {
        const catalogue = (productResult.data || []) as Product[];
        setProducts(catalogue);
        setCart(restoreCart(readLocal(cartKey), catalogue));
      }
      if (!categoryResult.error) setCategories((categoryResult.data || []) as Category[]);
      if (!settingResult.error && settingResult.data) {
        const values: Record<string, unknown> = {};
        settingResult.data.forEach((row: { key: string; value: unknown }) => { values[row.key] = row.value; });
        setSettings({
          store_name: String(values.store_name ?? DEFAULT_SETTINGS.store_name),
          announcement: String(values.announcement ?? DEFAULT_SETTINGS.announcement),
          hero_title: String(values.hero_title ?? DEFAULT_SETTINGS.hero_title),
          hero_subtitle: String(values.hero_subtitle ?? DEFAULT_SETTINGS.hero_subtitle),
          whatsapp_number: String(values.whatsapp_number ?? ""),
          shipping_fee: Number(values.shipping_fee ?? DEFAULT_SETTINGS.shipping_fee),
          free_shipping_threshold: Number(values.free_shipping_threshold ?? DEFAULT_SETTINGS.free_shipping_threshold)
        });
      }
      setLoading(false);
    }
    void loadStore().catch(() => {
      if (alive) {
        setLoading(false);
        setLoadError("We could not load the catalogue. Please refresh in a moment.");
      }
    });
    return () => { alive = false; };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = localDigits(search.trim().toLowerCase());
    const activeEntry = categories.find(category => category.id === activeCategory);
    let list = products.filter(product => {
      if (onlySaved && !saved.includes(product.id)) return false;
      if (inStock && stockLimit(product) === 0) return false;
      if (budget && product.price > budget) return false;
      if (activeCategory !== "all" && activeEntry && !inCategory(product, activeEntry)) return false;
      const terms = [product.name, product.description, product.short_description, product.sku,
        product.category?.name, ...(product.tags || [])].join(" ").toLowerCase();
      return !query || query.split(/\s+/).every(word => terms.includes(word.replace(/^#/, "")));
    });
    if (sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "newest") list = [...list].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    if (sort === "featured") list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    return list;
  }, [products, categories, activeCategory, search, sort, budget, inStock, saved, onlySaved]);

  // Funnel: what shoppers look for, reported once typing settles, with results = 0 for dead ends.
  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) return;
    const results = filteredProducts.length;
    const timer = window.setTimeout(() => track("search", { query, results }), 800);
    return () => window.clearTimeout(timer);
  }, [search, filteredProducts.length]);

  const available = products.filter(p => stockLimit(p) > 0);
  const featured = available.find(p => p.featured) || available.find(p => p.sku === "582") || available[0] || products[0];
  const heroImage = featured?.images?.[0] || products[0]?.images?.[0] || fallbackImage;

  const categoryTiles = useMemo(() => categories
    .filter((category) => category.id !== "all")
    .map((category) => {
      const matches = products.filter(product => inCategory(product, category));
      return { category, count: matches.length, image: matches[0]?.images?.[0] };
    })
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3), [categories, products]);

  const navCategories = useMemo(() => categoryTiles.length
    ? categoryTiles.map((entry) => entry.category)
    : categories.filter((category) => category.id !== "all").slice(0, 3), [categoryTiles, categories]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const { subtotal, shipping, total } = totals(cart, settings.shipping_fee, settings.free_shipping_threshold);
  const number = formatWhatsAppNumber(settings.whatsapp_number);
  const whatsappConfigured = validPhone(number);
  const productWhatsApp = (product: Product, quantity = 1): string => whatsappConfigured && stockLimit(product) > 0
    ? getWhatsAppUrl(number, getProductOrderMessage(product, settings.store_name, quantity))
    : "";

  const supportWhatsApp = (): string => whatsappConfigured
    ? getWhatsAppUrl(settings.whatsapp_number, "Hello " + settings.store_name + "! I have a question about a bag on your website.")
    : "";

  const orderMessage = [
    "Hello " + settings.store_name + "! I'd like to order:",
    ...cart.map(({ product, quantity }) => product.name + (product.sku ? " (#" + product.sku + ")" : "") +
      " × " + quantity + " — " + money(product.price * quantity)),
    "Subtotal: " + money(subtotal),
    "Delivery: " + (shipping ? money(shipping) : "Free"),
    "Total: " + money(total),
    "Please confirm availability and delivery. Thank you!"
  ].join("\n");
  const cartWhatsApp = () => getWhatsAppUrl(number, orderMessage);

  const updateQuantity = (productId: string, difference: number) => {
    setCart(current => current
      .map(line => line.product.id === productId
        ? { ...line, quantity: Math.min(stockLimit(line.product), line.quantity + difference) }
        : line)
      .filter(line => line.quantity > 0));
  };

  const addToCart = (product: Product, quantity = 1, checkout = false) => {
    const found = cart.find(line => line.product.id === product.id);
    if (!found && cart.length >= MAX_LINES) {
      setNotice("Your bag can hold up to 30 different products.");
      return;
    }
    if ((found?.quantity ?? 0) + quantity > stockLimit(product)) {
      setNotice("Your bag already contains the maximum available quantity.");
      return;
    }
    setCart(current => found
      ? current.map(line => line.product.id === product.id ? { ...line, quantity: line.quantity + quantity } : line)
      : [...current, { product, quantity }]);
    track("add_to_bag", { product_id: product.id, product_slug: product.slug, price: Number(product.price), quantity, cart_size: cartCount + quantity });
    if (checkout) openCheckout();
    else if (selected) setCartOpen(true);
    else setNotice(product.name + " added to your bag.");
  };

  const openProduct = (product: Product) => {
    navigate(productSharePath(product));
  };

  const openCheckout = () => {
    setCartOpen(false);
    setCheckoutError("");
    setReceipt(null);
    setCheckoutOpen(true);
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (placingOrder) return;
    setCheckoutError("");
    if (!supabase) {
      setCheckoutError("Connect your Supabase project and import the real catalogue before placing live orders.");
      return;
    }
    if (!cart.length || cart.some((line) => line.product.id.startsWith("demo-"))) {
      setCheckoutError("The preview products cannot be ordered. Add your real products from the admin dashboard first.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const phone = localDigits(String(form.get("phone") || "").trim());
    if (!validPhone(phone)) {
      setCheckoutError("Enter a phone number with 8 to 15 digits.");
      return;
    }
    if (String(form.get("name")).trim().length < 2 || String(form.get("address")).trim().length < 8) {
      setCheckoutError("Enter your name and complete delivery address.");
      return;
    }
    setPlacingOrder(true);
    try {
      const { data, error } = await supabase.rpc("create_customer_order", {
        p_customer_name: String(form.get("name") || ""),
        p_customer_phone: phone,
        p_customer_address: String(form.get("address") || ""),
        p_customer_note: String(form.get("note") || ""),
        p_items: cart.map((line) => ({ product_id: line.product.id, quantity: line.quantity }))
      });
      if (error) throw error;
      const placed = data as OrderReceipt;
      if (!placed?.order_number) throw new Error("Please contact the shop to confirm your order.");
      setReceipt(placed);
      setProducts(items => items.map(product => {
        const line = cart.find(entry => entry.product.id === product.id);
        return line && product.stock_quantity != null
          ? { ...product, stock_quantity: Math.max(0, product.stock_quantity - line.quantity) }
          : product;
      }));
      track("checkout_submitted", {
        order_number: placed.order_number,
        total: Number(placed.total),
        item_count: cartCount
      });
      setCart([]);
    } catch (error) {
      const reason = error && typeof error === "object" && "message" in error ? String(error.message) : "";
      setCheckoutError(/not enough stock|no longer available/i.test(reason)
        ? "Availability has changed. Refresh the page to update your bag before ordering."
        : "We couldn’t confirm the order. Check with the shop before trying again to avoid a duplicate.");
    } finally {
      setPlacingOrder(false);
    }
  };

  const goToCollection = (categoryId = "all") => {
    const picked = categories.find((category) => category.id === categoryId);
    setActiveCategory(categoryId);
    const nextPath = picked && categoryId !== "all" ? categoryPath(picked) : "/";
    navigate(nextPath, { keepScroll: true });
    setMenuOpen(false);
    requestAnimationFrame(() => document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }));
  };

  // Funnel: narrowing the grid, so "shop all" links stay untracked.
  const filterByCategory = (categoryId: string) => {
    track("category_filter", { category: categories.find((category) => category.id === categoryId)?.slug || "all" });
    goToCollection(categoryId);
  };

  const freeDeliveryNote = settings.free_shipping_threshold > 0
    ? "Free delivery from " + money(settings.free_shipping_threshold)
    : "Delivery across Bangladesh";

  // The phone bar only earns its space once there is a bag to check out and the hero is gone.
  const showStickyBar = pastHero && cartCount > 0;

  const clearFilters = () => {
    setBudget(0);
    setSearch("");
    setOnlySaved(false);
    setInStock(false);
    goToCollection();
  };
  const showSaved = () => {
    clearFilters();
    setOnlySaved(!onlySaved);
  };

  return (
    <div className={selected ? "store-shell sf-product-page-shell" : showStickyBar ? "store-shell is-past-hero" : "store-shell"}>
      {preview && <div className="demo-banner">
        <span>Demo store · Sample products</span>
        <button onClick={() => setStudio(true)}>Get a store like this <Icon name="arrow" size={15}/></button>
      </div>}
      {studio && <Studio close={() => setStudio(false)} />}
      {pairing ? (
        <PairPage slug={pairing} products={products} settings={settings} cart={cart}
          loading={loading} error={loadError} browse={clearFilters} open={openProduct}
          viewBag={() => setCartOpen(true)}
          add={items => {
            setCart(current => [...current, ...items.map(product => ({ product, quantity: 1 }))]);
            for (const product of items) {
              track("add_to_bag", { product_id: product.id, product_slug: product.slug, price: product.price,
                quantity: 1, cart_size: cartCount + items.length, source: pairing });
            }
            setCartOpen(true);
          }} />
      ) : selected ? (
        <ProductPage
          key={selected.id}
          product={selected}
          navigate={navigate}
          addToCart={addToCart}
          openBag={() => setCartOpen(true)}
          goBack={() => goToCollection(activeCategory)}
          inBag={cart.find(line => line.product.id === selected.id)?.quantity ?? 0}
          preview={preview}
          saved={saved.includes(selected.id)}
          toggleSaved={() => toggleSaved(selected.id)}
          settings={settings}
          cartCount={cartCount}
          whatsappConfigured={whatsappConfigured}
          productWhatsApp={productWhatsApp}
          supportWhatsApp={supportWhatsApp}
          related={available.filter(p => p.id !== selected.id).sort((a, b) =>
            Number(b.category_id === selected.category_id) - Number(a.category_id === selected.category_id)).slice(0, 4)}
          categories={categories}
        />
      ) : <>
      {!preview && <div className="sf-announce">
        <div className="sf-wrap">
          <span>{settings.announcement === DEFAULT_SETTINGS.announcement ? freeDeliveryNote : settings.announcement}</span>
          <span className="sf-announce-links">
            <span>Cash on delivery available</span>
            {whatsappConfigured ? <a data-wa="announcement" href={supportWhatsApp()} target="_blank" rel="noreferrer">WhatsApp {settings.whatsapp_number}</a> : null}
          </span>
        </div>
      </div>}

      <header className="sf-header">
        <div className="sf-wrap sf-header-inner">
          <button className="sf-icon-btn sf-menu-btn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={19} />
          </button>
          <button className="sf-logo" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <span className="sf-logo-text">{settings.store_name}</span>
          </button>
          <nav className="sf-nav">
            <button onClick={clearFilters}>All bags</button>
            {navCategories.map((category) => (
              <button key={category.id} onClick={() => goToCollection(category.id)}>{category.name}</button>
            ))}
            <a href="#our-story">Our story</a>
          </nav>
          <div className="sf-header-actions">
            <label className="sf-search">
              <Icon name="search" size={17} />
              <input
                value={search}
                onChange={(event) => { setSearch(event.target.value); document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}
                placeholder="Search bags"
                aria-label="Search products"
              />
            </label>
            {whatsappConfigured ? (
              <a className="sf-icon-btn wa" data-wa="header" href={supportWhatsApp()} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp">
                <Icon name="whatsapp" size={20} />
              </a>
            ) : null}
            <button className="sf-icon-btn saved-toggle" onClick={showSaved} aria-pressed={onlySaved} aria-label="Saved bags">
              <Icon name="heart" size={20}/>{saved.length > 0 && <b>{saved.length}</b>}
            </button>
            <button className="sf-bag-btn" onClick={() => setCartOpen(true)} aria-label="Open bag">
              <Icon name="bag" size={19} /><span>Bag</span><b>{cartCount}</b>
            </button>
          </div>
        </div>
      </header>
      {menuOpen && <Modal label="Shop menu" drawer onClose={() => setMenuOpen(false)}>
        <nav className="sf-drawer shop-menu">
          <div className="sf-drawer-head"><h3>Shop bags</h3><button className="sf-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}><Icon name="close"/></button></div>
          <button onClick={clearFilters}>All bags</button>
          {categories.filter(c => c.id !== "all").map(c => <button key={c.id} onClick={() => { setSearch(""); setOnlySaved(false); goToCollection(c.id); }}>{c.name}<Icon name="arrow" size={16}/></button>)}
          <button onClick={showSaved}>Saved bags ({saved.length})</button>
          <button onClick={() => { setMenuOpen(false); document.getElementById("our-story")?.scrollIntoView(); }}>Our story</button>
        </nav>
      </Modal>}
      <main>
        <Hero settings={settings} products={available} preview={preview}
          shop={clearFilters} open={openProduct} support={supportWhatsApp()} loading={loading}/>
        <section className="sf-trust" aria-label="Shopping information">
          <div className="sf-wrap benefit-row">
            <span><Icon name="truck" size={20}/>{freeDeliveryNote}</span>
            <span><Icon name="shield" size={19}/>Cash on delivery</span>
            {whatsappConfigured ? <a data-wa="benefits" href={supportWhatsApp()} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={19}/>WhatsApp support</a> :
              <button onClick={showSaved}><Icon name="heart" size={18}/>Saved bags</button>}
          </div>
        </section>
        {categoryTiles.length ? (
          <section className="sf-section">
            <div className="sf-wrap">
              <div className="sf-section-head">
                <div>
                  <p className="sf-eyebrow">FIND YOUR FIT</p>
                  <h2>Shop by <em>category</em></h2>

                </div>
                <button className="sf-link" onClick={clearFilters}>Shop all bags <Icon name="arrow" size={15} /></button>
              </div>
              <div className="sf-tiles">
                {categoryTiles.map(({ category, count, image }) => (
                  <button className="sf-tile" key={category.id} onClick={() => filterByCategory(category.id)}>
                    <ProductImage src={image || heroImage} alt={category.name} loading="lazy" sizes="(max-width: 620px) 100vw, (max-width: 900px) 50vw, 360px" />
                    <span className="sf-tile-copy">
                      <small>{count} {count === 1 ? "style" : "styles"}</small>
                      <strong>{category.name}</strong>
                      <span>Explore <Icon name="arrow" size={15} /></span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section id="collection" className="sf-section sf-collection">
          <div className="sf-wrap">
            <div className="sf-section-head">
              <div>
                <p className="sf-eyebrow">THE COLLECTION</p>
                <h2>{onlySaved ? "Saved bags" : <>Find your <em>new favourite</em></>}</h2>
                <p className="sf-section-sub" aria-live="polite">{loading ? "Loading…" : filteredProducts.length + (filteredProducts.length === 1 ? " bag" : " bags")}</p>
              </div>
              <button className="sf-link" onClick={clearFilters}>Clear filters</button>
            </div>
            <div className="shop-filters">
              <label className="sf-search"><Icon name="search" size={17}/>
                <input type="search" value={search} placeholder="Search by name or product code" aria-label="Search collection" onChange={e => setSearch(e.target.value)}/>
              </label>
              <label className="sf-sort"><select value={budget} aria-label="Maximum price" onChange={e => setBudget(Number(e.target.value))}>
                <option value={0}>Any price</option>
                {[1000,1500,2000,2500,3000].map(n => <option key={n} value={n}>Up to {money(n)}</option>)}
              </select></label>
              <label className="stock-toggle"><input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)}/>Hide sold out</label>
            </div>
            <div className="sf-toolbar">
              <div className="sf-chips">
                <button className={activeCategory === "all" ? "sf-chip active" : "sf-chip"} onClick={() => filterByCategory("all")}>All bags</button>
                {categories.filter((category) => category.id !== "all").map((category) => (
                  <button key={category.id} className={activeCategory === category.id ? "sf-chip active" : "sf-chip"} onClick={() => filterByCategory(category.id)}>{category.name}</button>
                ))}
              </div>
              <label className="sf-sort">Sort
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
            {loadError ? <div className="sf-alert">{loadError}</div> : null}
            {loading ? (
              <div className="sf-loading">{[1, 2, 3, 4].map((item) => <div className="sf-skel" key={item}><span /><i /><i /></div>)}</div>
            ) : null}
            {!loading && !loadError && filteredProducts.length === 0 ? (
              <div className="sf-empty">
                <h3>{onlySaved ? "No saved bags here yet." : "No bags match your filters."}</h3>
                <p>{onlySaved ? "Tap the heart on a bag to save it on this device." : "Try a different word or browse the full collection."}</p>
                <button className="sf-btn sf-btn-ghost" onClick={clearFilters}>See all bags</button>
              </div>
            ) : null}
            {!loading && filteredProducts.length > 0 ? (
              <div className="sf-grid">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    whatsappHref={productWhatsApp(product)}
                    saved={saved.includes(product.id)}
                    toggleSaved={() => toggleSaved(product.id)}
                    onOpen={openProduct}
                    onAdd={addToCart}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section id="our-story" className="sf-section">
          <div className="sf-wrap sf-story">
            <div className="sf-story-copy">
              <p className="sf-eyebrow">THE WAY WE SEE IT</p>
              <h2>Good style should<br /><em>feel like you.</em></h2>
              <p>We believe the right bag is more than something you carry. It is part of the little rituals, big plans and everyday stories that make a day yours. That is the feeling behind Bag Bari.</p>
              <button className="sf-link" onClick={() => goToCollection()}>Find a little something <Icon name="arrow" size={15} /></button>
            </div>
            <div className="sf-story-media">
              <ProductImage src={products[1]?.images?.[0] || heroImage} alt="A Bag Bari piece ready for the day" loading="lazy" sizes="(max-width: 900px) 100vw, 44vw" />
            </div>
          </div>
        </section>

        {whatsappConfigured && <section className="sf-section tight sf-contact">
          <div className="sf-wrap sf-contact-inner">
            <div>
              <p className="sf-eyebrow">NEED A HAND?</p>
              <h2>Message us on WhatsApp.</h2>
              <p>Not sure which bag suits you, or want to confirm stock before ordering? Send us a message — we reply personally.</p>
            </div>
            <div className="sf-contact-actions">
              {whatsappConfigured ? (
                <>
                  <a className="sf-btn sf-btn-wa" href={supportWhatsApp()} target="_blank" rel="noreferrer">
                    <Icon name="whatsapp" size={18} /> Chat with us
                  </a>
                  <a className="sf-btn sf-btn-ghost" href={"tel:+" + number}>{settings.whatsapp_number}</a>
                </>
              ) : (
                <button className="sf-btn" onClick={() => goToCollection()}>Browse the collection</button>
              )}
            </div>
          </div>
        </section>}
      </main>

      <footer className="sf-footer">
        <div className="sf-wrap">
          <div className="sf-footer-grid">
            <div>
              <div className="sf-footer-brand">
                <img className="sf-logo-mark" src="/favicon/favicon-96x96.png" alt="" width={54} height={54} />
                <div><strong>{settings.store_name}</strong><small>THE EVERYDAY EDIT</small></div>
              </div>
              <p>Carry a little more of what makes you, you.</p>
            </div>
            <div className="sf-footer-col">
              <strong>Shop</strong>
              <button onClick={clearFilters}>All bags</button>
              {navCategories.slice(0, 2).map((category) => <button key={category.id} onClick={() => goToCollection(category.id)}>{category.name}</button>)}
              <a href="#our-story">Our story</a>
            </div>
            <div className="sf-footer-col">
              <strong>Contact</strong>
              {whatsappConfigured ? <a data-wa="footer" href={supportWhatsApp()} target="_blank" rel="noreferrer">WhatsApp {settings.whatsapp_number}</a> : null}
              <span style={{ color: "#b0a48c", fontSize: 13 }}>Cash on delivery</span>
              {preview ? <button onClick={() => setStudio(true)}>Request a store quote</button> : <button onClick={() => navigate("/admin")}>Store admin</button>}
            </div>
          </div>
          <div className="sf-footer-bottom">
            <span>© {new Date().getFullYear()} {settings.store_name}. All rights reserved.</span>
            <span>{freeDeliveryNote}</span>
          </div>
        </div>
      </footer>

      {showStickyBar ? (
        <div className="sf-sticky">
          <span className="sf-sticky-total">
            <strong>{money(cartCount ? total : 0)}</strong>
            <small>{cartCount ? cartCount + (cartCount === 1 ? " item in bag" : " items in bag") : "No items yet"}</small>
          </span>
          <button className="sf-btn sf-btn-ghost" onClick={() => setCartOpen(true)}>View bag</button>
          {whatsappConfigured && <a className="sf-btn sf-btn-wa" data-wa="sticky_bar" href={cartWhatsApp()} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={17} /> WhatsApp
          </a>}
        </div>
      ) : null}
      </>}

      {notice && !cartOpen && !checkoutOpen && <div className="sf-toast" role="status">{notice}</div>}
      {cartOpen ? (
        <Modal label="Your bag" drawer onClose={() => setCartOpen(false)}>
          <aside className="sf-drawer" aria-label="Your bag">
            <div className="sf-drawer-head">
              <div><p className="sf-eyebrow">YOUR SELECTION</p><h3>Your bag <span>({cartCount})</span></h3></div>
              <button className="sf-close" onClick={() => setCartOpen(false)} aria-label="Close bag"><Icon name="close" /></button>
            </div>
            {cart.length === 0 ? (
              <div className="sf-empty" style={{ flex: 1, display: "grid", placeContent: "center" }}>
                <h3>Your bag is empty.</h3>
                <p>Add a piece you love to get started.</p>
                <button className="sf-btn" onClick={() => { setCartOpen(false); goToCollection(activeCategory); }}>Browse the collection</button>
              </div>
            ) : (
              <>
                <div className="sf-cart-lines">
                  {cart.map((line) => (
                    <div className="sf-cart-line" key={line.product.id}>
                      <ProductImage src={line.product.images?.[0] || fallbackImage} alt={line.product.name} sizes="84px" />
                      <div className="sf-cart-info">
                        <strong>{line.product.name}{line.product.sku && " · #" + line.product.sku}</strong>
                        <span>{money(line.product.price)}</span>
                        <div className="sf-qty">
                          <button onClick={() => updateQuantity(line.product.id, -1)} aria-label="Decrease quantity"><Icon name="minus" size={13} /></button>
                          <span>{line.quantity}</span>
                          <button disabled={line.quantity >= stockLimit(line.product)} onClick={() => updateQuantity(line.product.id, 1)} aria-label="Increase quantity"><Icon name="plus" size={13} /></button>
                        </div>
                      </div>
                      <button className="sf-remove" onClick={() => setCart((current) => current.filter((item) => item.product.id !== line.product.id))} aria-label="Remove item"><Icon name="trash" size={17} /></button>
                    </div>
                  ))}
                </div>
                <div className="sf-drawer-foot">
                  {settings.free_shipping_threshold > 0 ? (
                    <div className="sf-ship-hint"><progress aria-label="Free delivery progress" value={Math.min(subtotal, settings.free_shipping_threshold)} max={settings.free_shipping_threshold}/>{subtotal >= settings.free_shipping_threshold ? "You've unlocked free delivery." : "Add " + money(settings.free_shipping_threshold - subtotal) + " more for free delivery."}</div>
                  ) : null}
                  <div className="sf-sum-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                  <div className="sf-sum-row"><span>Delivery</span><strong>{shipping === 0 ? "FREE" : money(shipping)}</strong></div>
                  <div className="sf-sum-row total"><span>Total</span><span>{money(total)}</span></div>
                  <button className="sf-btn sf-btn-block" onClick={openCheckout}>{preview ? "Preview checkout" : "Continue to checkout"} <Icon name="arrow" size={17} /></button>
                  {whatsappConfigured && <a className="sf-btn sf-btn-wa sf-btn-block" data-wa="cart_drawer" href={cartWhatsApp()} target="_blank" rel="noreferrer">
                    <Icon name="whatsapp" size={18} /> Order on WhatsApp
                  </a>}
                  <small className="sf-secure"><Icon name="shield" size={14} /> {preview ? "Demo only · No real order" : "Cash on delivery"}</small>
                </div>
              </>
            )}
          </aside>
        </Modal>
      ) : null}

      {checkoutOpen ? (
        <Modal label="Checkout" busy={placingOrder} onClose={() => setCheckoutOpen(false)}>
          <div className="sf-checkout">
            <div className="sf-checkout-head">
              <div><p className="sf-eyebrow">ALMOST YOURS</p><h2>{receipt ? "Order received." : preview ? "Checkout preview" : "Delivery details"}</h2></div>
              <button className="sf-close" disabled={placingOrder} onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><Icon name="close" /></button>
            </div>
            {preview ? (
              <div className="sample-order">
                <p>This demo creates a WhatsApp draft. No order or message will be sent.</p>
                <pre>{orderMessage}</pre>
                <button className="sf-btn" onClick={() => { setCheckoutOpen(false); setStudio(true); }}>Get a store like this <Icon name="arrow" size={16}/></button>
              </div>
            ) : receipt ? (
              <div className="sf-success">
                <span className="sf-success-mark"><Icon name="check" size={34} /></span>
                <h3>It's in our hands now.</h3>
                <p>Your order is placed. Our team will confirm delivery details with you shortly.</p>
                <div className="sf-receipt">
                  <small>ORDER NUMBER</small>
                  <strong>{receipt.order_number}</strong>
                  <div className="sf-receipt-total"><span>Order total</span><strong>{money(Number(receipt.total))}</strong></div>
                </div>
                <button className="sf-btn sf-btn-block" onClick={() => { setReceipt(null); setCheckoutOpen(false); clearFilters(); }}>Back to the collection <Icon name="arrow" size={17} /></button>
              </div>
            ) : (
              <div className="sf-checkout-grid">
                <form className="sf-form" onSubmit={placeOrder}>
                  <label>Full name<input autoComplete="name" name="name" required minLength={2} maxLength={120} placeholder="Your name" /></label>
                  <label>Phone number<input type="tel" autoComplete="tel" name="phone" required minLength={8} maxLength={30} inputMode="tel" placeholder="01XXXXXXXXX" /></label>
                  <label>Delivery address<textarea autoComplete="street-address" name="address" required minLength={8} maxLength={600} rows={3} placeholder="House, road, area, district" /></label>
                  <label>Order note <span className="sf-label-note">OPTIONAL</span><textarea maxLength={500} name="note" rows={2} placeholder="Any delivery instructions?" /></label>
                  {checkoutError ? <div className="sf-alert" role="alert">{checkoutError}</div> : null}
                  <button className="sf-btn sf-btn-block" disabled={placingOrder || cart.length === 0}>
                    {placingOrder ? "Placing your order…" : "Confirm order · " + money(total)} <Icon name="arrow" size={17} />
                  </button>
                  <small className="sf-cod"><Icon name="shield" size={14} /> Cash on delivery · no online payment needed</small>
                </form>
                <div className="sf-summary">
                  <h3>Your bag</h3>
                  {cart.map((line) => (
                    <div className="sf-sum-item" key={line.product.id}>
                      <ProductImage src={line.product.images?.[0] || fallbackImage} alt="" sizes="52px" />
                      <div><strong>{line.product.name}{line.product.sku && " · #" + line.product.sku}</strong><small>Qty {line.quantity}</small></div>
                      <b>{money(line.product.price * line.quantity)}</b>
                    </div>
                  ))}
                  <div className="sf-sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                  <div className="sf-sum-row"><span>Delivery</span><span>{shipping === 0 ? "FREE" : money(shipping)}</span></div>
                  <div className="sf-sum-row total"><span>Total</span><span>{money(total)}</span></div>
                  {whatsappConfigured ? (
                    <a className="sf-btn sf-btn-wa sf-btn-block" data-wa="checkout" style={{ marginTop: 14 }} href={cartWhatsApp()} target="_blank" rel="noreferrer">
                      <Icon name="whatsapp" size={18} /> Order on WhatsApp
                    </a>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
