"""Local smoke test. All API requests use synthetic data and external traffic is blocked."""
from shutil import which
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import expect, sync_playwright

STORE = "http://127.0.0.1:5192"
API = "https://catalog.example.test/rest/v1/"
bag = dict(id="sample", slug="woven", name="Woven Tote", sku="582", price=1500,
           images=["/catalog-demo.webp"], category_id="totes", is_active=True,
           stock_quantity=2, featured=True)
data = {
    "products": [bag, dict(bag, id="other", name="Mini", slug="mini", sku="99",
                           price=800, stock_quantity=0)],
    "categories": [dict(id="totes", name="Totes", slug="totes")],
    "store_settings": [dict(key="whatsapp_number", value="01712345678")],
}


def check(page):
    calls, orders, errors = [], [], []

    def handle(route):
        request = route.request
        if request.url.startswith(STORE + "/"):
            return route.continue_()
        if not request.url.startswith(API):
            return route.abort()
        path = request.url[len(API):].split("?")[0]
        calls.append(path)
        if request.method == "GET" and path in data:
            return route.fulfill(json=data[path])
        if request.method == "POST" and path == "rpc/create_customer_order":
            orders.append(request.post_data_json)
            if len(orders) == 1:
                return route.fulfill(status=400, json={"message": "Not enough stock for Woven Tote"})
            return route.fulfill(json=dict(id="fake", order_number="TEST-1", total=3000))
        return route.abort()

    page.route("**/*", handle)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(5000)
    page.add_init_script("""if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("bag-style-cart", "{}");
        sessionStorage.setItem("seeded", "true");
    }""")
    page.goto(STORE + "/p/woven")
    el = page.locator
    expect(el(".sf-product-page-name")).to_have_text("Woven Tote")
    el(".save-item").click()
    el(".sf-product-page-buy-now").click()
    expect(el(".sf-checkout")).to_contain_text("1,580")
    page.keyboard.press("Escape")
    page.get_by_label("Open bag").click()
    expect(el(".sf-ship-hint")).to_contain_text("1,500")
    page.keyboard.press("Escape")
    el(".sf-product-page-add").click()
    expect(el(".sf-ship-hint")).to_contain_text("unlocked")
    expect(el(".sf-qty button").last).to_be_disabled()
    link = urlparse(el('[data-wa="cart_drawer"]').get_attribute("href"))
    assert link.path == "/8801712345678"
    message = parse_qs(link.query)["text"][0]
    assert "#582" in message and "× 2" in message and "3,000" in message
    page.get_by_text("Continue to checkout").click()
    el('[name="name"]').fill("QA Example")
    el('[name="phone"]').fill("abcdefgh")
    el('[name="address"]').fill("Example road, test city")
    submit = el(".sf-form button")
    submit.click()
    expect(el('[role="alert"]')).to_contain_text("phone")
    assert not orders
    el('[name="phone"]').fill("০১৭১২৩৪৫৬৭৮")
    submit.click()
    expect(el('[role="alert"]')).to_contain_text("Availability")
    expect(el('[name="name"]')).to_have_value("QA Example")
    assert orders[0]["p_items"] == [dict(product_id="sample", quantity=2)]
    assert orders[0]["p_customer_phone"] == "01712345678"
    submit.click()
    expect(el(".sf-receipt")).to_contain_text("TEST-1")
    expect(el(".sf-product-page-add")).to_be_disabled()
    page.get_by_text("Back to the collection").click()
    expect(el(".sf-bag-btn b")).to_have_text("0")
    page.reload()
    page.get_by_label("Saved bags", exact=True).click()
    expect(el(".sf-card")).to_have_count(1)
    page.get_by_text("Clear filters").click()
    expect(el(".sf-card")).to_have_count(2)
    expect(el(".sf-card").last.locator(".sf-add")).to_be_disabled()
    expect(el(".sf-card").last.locator("[data-wa]")).to_have_count(0)
    page.get_by_label("Search collection").fill("#৫৮২")
    expect(el(".sf-card")).to_have_count(1)
    page.get_by_label("Maximum price").select_option("1000")
    expect(el(".sf-card")).to_have_count(0)
    page.get_by_text("Clear filters").click()
    page.get_by_label("Open menu").click()
    el(".shop-menu").get_by_text("Totes").click()
    expect(page).to_have_url(STORE + "/c/totes")
    expect(el(".sf-card")).to_have_count(2)
    logo = el("header .sf-logo-mark")
    expect(logo).to_have_attribute("src", "/favicon/web-app-manifest-192x192.png")
    expect(logo).to_have_js_property("naturalWidth", 192)
    for width in (320, 375, 400, 640, 768, 1024, 1121, 1360):
        page.set_viewport_size({"width": width, "height": 840})
        expect(logo).to_be_visible()
        expect(el('[data-wa="header"]')).to_be_visible()
        assert page.evaluate("""() => [...document.querySelectorAll(
          '.sf-header-inner,.campaign-caption,.sf-card-actions,.sf-toolbar,.shop-filters'
        )].every(el => el.scrollWidth <= el.clientWidth + 2)"""), width

    data["products"] = [
        dict(bag, id="pack", name="Backpack", slug="pack", sku="605", price=1550),
        dict(bag, id="travel", name="Travel Bag", slug="travel", sku="774", price=1450)
    ]
    page.goto(STORE + "/pair/work-travel")
    expect(logo).to_be_visible()
    expect(el(".pair-order")).to_contain_text("3,000")
    expect(el(".pair-order")).to_contain_text("Free delivery")
    page.get_by_text("Add both to bag").click()
    expect(el(".sf-cart-line")).to_have_count(2)
    el(".sf-remove").first.click()
    page.keyboard.press("Escape")
    el(".pair-order button").click()
    expect(el(".sf-cart-line")).to_have_count(2)
    expect(el(".sf-drawer-foot")).to_contain_text("3,000")
    page.keyboard.press("Escape")
    data["products"][1]["stock_quantity"] = 0
    page.reload()
    expect(el(".pair-order")).to_contain_text("sold out")
    expect(el(".pair-order button")).to_have_count(0)
    data["products"].pop()
    page.reload()
    expect(el(".sf-empty")).to_contain_text("no longer available")

    before = len(calls)
    page.goto(STORE + "/demo")
    expect(logo).to_be_visible()
    el(".campaign-link").click()
    expect(page).to_have_url(STORE + "/demo/p/everyday-tote")
    el(".sf-product-page-buy-now").click()
    expect(el(".sample-order")).to_contain_text("No order")
    expect(el("dialog input")).to_have_count(0)
    el(".sample-order button").click()
    el(".studio input").fill("My Shop & Co")
    draft = el(".studio a.sf-btn").get_attribute("href")
    assert draft.startswith("mailto:") and "My%20Shop%20%26%20Co" in draft
    assert len(calls) == before and len(orders) == 2
    assert not errors, errors
    print("Passed checkout, receipt, saved items, search, mobile menu, responsive layout, pairings and demo isolation.")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page(viewport={"width": 375, "height": 812}))
        browser.close()
