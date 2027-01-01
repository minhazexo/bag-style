# Bag Bari

[Shop Bag Bari](https://bagbari.vercel.app/) · [Try the shop-owner demo](https://bagbari.vercel.app/demo) · [Request a storefront quote](mailto:mehrabhossain7102@gmail.com?subject=Storefront%20quote)

Bag Bari is a mobile storefront for a Bangladesh bag shop. Search by name or product code, save favourites on this device and see delivery charges before checkout. The shop team can update products, stock and orders in a private dashboard.

<p align="center">
  <img src="screenshots/shop/home.png" width="235" alt="Bag Bari home with a silver handbag and a link to the collection" />
  <img src="screenshots/shop/bag.png" width="235" alt="Shopping bag with the product code, delivery total and ordering choices" />
</p>

The screenshots show a public catalog snapshot. Listings and prices can change. For a walkthrough without placing orders, use [the demo](https://bagbari.vercel.app/demo). It has separate sample items and local storage. It previews an order and lets visitors draft a quote request in their own email app.

## Shoppable pairings

[Work & travel](https://bagbari.vercel.app/pair/work-travel) and [An evening out](https://bagbari.vercel.app/pair/evening) link directly to two related items. The page calculates the price and delivery from the current catalog. Adding the pair skips items already in the bag. Maintain [the two product codes per pairing](src/pairs.json) when changing the range.

## Two ways to order

| WhatsApp inquiry | Cash on delivery |
| --- | --- |
| The shopper opens a draft message with item details and quantities. They review and send it, then the shop confirms availability and delivery in chat. Opening WhatsApp alone does not create an order. | The shopper submits the checkout form. A [Supabase database function](supabase/schema.sql) records a pending order. Staff can review it and update its status from the dashboard. |

## Development

The project uses React, TypeScript, Vite, Bun and Supabase. [Product message formatting](src/lib.ts) and [product pages](src/ProductPage.tsx) are separate from the [storefront and checkout](src/Storefront.tsx).

### Local setup

Install Bun and run `bun install --frozen-lockfile` followed by `bun run dev`. Without Supabase credentials, the shop runs in sample mode. With credentials, use `/demo` for the sample catalog. For a new live store, copy `.env.example` to `.env.local` and follow the Supabase setup below. Customize the contact in [Studio.tsx](src/Studio.tsx) for your business.

### Checks

Run `bun test` and `bun run build` for unit checks, TypeScript and the production build. The optional browser check uses Python Playwright and Chromium. It blocks external requests and simulates checkout locally. Start this test server in one terminal.

```sh
VITE_SUPABASE_URL=https://catalog.example.test VITE_SUPABASE_PUBLISHABLE_KEY=demo-test-public bun run dev --host 127.0.0.1 --port 5192 --strictPort
```

In another terminal with Playwright installed, run `python tests/storefront.py`. It covers product links, cart limits, checkout failure and success, saved bags, Bangla digits, mobile navigation, layout and demo isolation.

## Supabase setup

- Use `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Never expose a `service_role` / secret key in a VITE variable or browser bundle.
- Run `supabase/schema.sql`. It creates categories, products, settings, the admin allow-list, orders, order items, a secure checkout RPC, RLS policies and the public `product-images` bucket.
- Supabase changed default Data API exposure behaviour for new tables in 2026. The SQL grants Data API privileges explicitly. Also ensure the `public` schema is enabled in Project Settings → API → Data API.
- Create an admin user under Authentication → Users. Copy its UUID and run:

```sql
insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');
```

- Sign in at `/admin`. Set the correct WhatsApp number, shipping and storefront copy in Settings.

## Optional catalog import

For a new store, use an authorized catalog export. The [import helper](scripts/scrape-source.ts) can read Schema.org product data from sites you manage. Review product codes, unique slugs, prices, stock and photo rights before using the admin import.

## Store and orders

- Guest checkout works without a customer account.
- Cash on delivery is the initial payment method.
- Product prices, stock, shipping and totals are calculated in the database checkout function, not trusted from the browser.
- Tracked stock is decremented inside the checkout transaction.
- Orders start as pending and can be managed from Admin → Orders.
- WhatsApp ordering opens a pre-filled message with the cart items. The store team must confirm the conversation. Clicking the link alone does not create a recorded order.
- Online card or mobile-wallet payments are not enabled. Add a payment provider only after its merchant account and server-side verification flow are available.

## Vercel

1. Import `minhazexo/bag-style` into Vercel. `vercel.json` pins the framework preset, `bun install --frozen-lockfile`, `bun run build` and the `dist` output directory, so keep the tracked `bun.lock` in sync with `package.json` (CI enforces the same).
2. Add these Environment Variables to the project (Production, Preview and Development): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` (for example `https://bagbari.vercel.app`, no trailing slash). Optionally add `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST`.
3. Deploy and add the custom domain in Vercel settings.
4. Shared links to `/p/<slug>` get their own title, description and Open Graph image: `bun run build` prerenders one page per product and category. Without `SITE_URL` on the deployment the sitemap, canonical links and product JSON-LD are skipped and the build log says so.
5. `vercel.json` rewrites unknown paths to `index.html` so `/admin` and other client routes survive a hard refresh. `/assets/*` is cached immutably, and the prerendered `/p/<slug>` and `/c/<slug>` pages plus `sitemap.xml` and `robots.txt` are served as real files.

## Before launch

Verify the store’s contact number, shipping rules, product photos and prices. Set stock counts for limited items. Empty stock fields mean untracked inventory. Mark products as featured in Admin to choose the first four available homepage recommendations. Verify order status handling with a staging database before taking orders.
