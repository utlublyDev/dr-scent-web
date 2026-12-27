import Link from "next/link"
import { applyCoupon, checkout, clearCoupon, getCheckout, localizeCartTitles, switchMarket } from "@/lib/cart"
import { getActiveRegion, getRegions } from "@/lib/region"
import { getLocale, translator } from "@/lib/i18n"
import { getCategories, listProducts, getGlobalReviews } from "@/lib/catalog"
import { getWishlist } from "@/lib/wishlist"
import { getCustomer } from "@/lib/auth"
import { ProductCard } from "@/components/ProductCard"
import { artFor } from "@/components/ProductStage"
import { CartLines } from "@/components/CartLines"
import type { DrawerLine } from "@/components/CartDrawer"

// live commerce data — never prerender this route (Next 16 cacheComponents)
export const instant = false


export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; coupon?: string }>
}) {
  const { error, coupon } = await searchParams
  const [locale, checkoutData, region, wishlist, customer, allRegions] = await Promise.all([
    getLocale(),
    getCheckout(),
    getActiveRegion(),
    getWishlist(),
    getCustomer(),
    getRegions(),
  ])
  const t = translator(locale)
  const cart = checkoutData?.cart ?? null
  const totals = checkoutData?.totals ?? null
  const currency = cart?.currency_code ?? region.currency_code ?? "aed"

  const money = (n: number) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)

  if (!cart || !totals || !cart.items?.length) {
    return (
      <div className="ds-wrap">
        <div className="ds-empty ds-empty-wide ds-cart-empty" data-reveal-single="">
          <div className="ds-big" aria-hidden="true">
            ✧
          </div>
          <h4>{t("cart.empty")}</h4>
          <p>{t("drawer.emptySub")}</p>
          <Link className="ds-btn ds-btn-gold" href="/shop">
            {t("drawer.browse")}
          </Link>
        </div>
      </div>
    )
  }

  // line items snapshot the title in the language they were added in; in Arabic show the catalogue's
  const titles = locale === "ar" ? await localizeCartTitles(cart) : {}
  const lines: DrawerLine[] = cart.items.map((item) => {
    const handle = item.product_handle ?? item.product?.handle ?? ""
    const art = artFor(handle)
    const unit = item.unit_price ?? 0
    return {
      id: item.id,
      handle,
      title: titles[handle] || item.product_title || item.title || "",
      variant: item.variant_title ?? item.variant?.title ?? null,
      qty: item.quantity ?? 1,
      unitPrice: unit,
      lineTotal: unit * (item.quantity ?? 1),
      art: art.art,
      photo: art.photo,
      thumb: art.thumb ?? item.thumbnail ?? null,
      subscription: (item as { metadata?: { subscription?: string } }).metadata?.subscription ?? null,
    }
  })

  const units = lines.reduce((s, l) => s + l.qty, 0)
  const { subtotal, delivery, tax, total, threshold, remaining } = totals
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100))
  const discount = cart.discount_total ?? 0
  const promoCode = (cart.promotions ?? [])[0]?.code ?? null
  const country = (region.countries?.[0]?.iso_2 ?? "ae").toLowerCase()
  // every market this backend sells to, so the shopper can switch to the one that matches delivery
  const markets = (allRegions ?? []).flatMap((r) =>
    (r.countries ?? []).map((c) => ({
      code: (c.iso_2 ?? "").toLowerCase(),
      label: `${c.display_name ?? c.iso_2} · ${(r.currency_code ?? "").toUpperCase()}`,
      regionId: r.id,
      current: r.id === region.id,
    }))
  )

  // Real cross-sell: the aroma oils that top up the diffusers already in the basket.
  const [categories, crossRatings, catalogue] = await Promise.all([
    getCategories(),
    getGlobalReviews(),
    listProducts(region.id, { limit: 8 }),
  ])
  const inCart = new Set(lines.map((l) => l.handle))
  const oilCategory = categories.find((c) => c.handle.includes("oil"))
  const crossSell = (
    oilCategory ? catalogue.filter((p) => p.handle.includes(oilCategory.handle.split("-")[0])) : catalogue
  )
    .filter((p) => !inCart.has(p.handle))
    .slice(0, 4)
  const savedHandles = new Set(wishlist)

  return (
    <div className="ds-wrap">
      <div className="ds-cart-head">
        <div>
          <h1>{t("cart.title")}</h1>
          <p className="ds-muted">
            {units} {units === 1 ? t("cart.unitOne") : t("cart.units")} · {currency.toUpperCase()}
          </p>
        </div>
        <Link className="ds-link-btn" href="/shop">
          <span aria-hidden="true">←</span> {t("cart.continue")}
        </Link>
      </div>

      {error && (
        <div className="ds-notice ds-notice-warn" role="alert">
          <b>{locale === "ar" ? "لم يكتمل الطلب" : "Checkout did not complete"}</b>
          <span>
            {error === "shipping"
              ? locale === "ar"
                ? "لا يوجد خيار شحن مُعدّ لهذا السوق بعد."
                : "This market has no delivery option configured yet."
              : decodeURIComponent(error)}
          </span>
        </div>
      )}

      <div className="ds-cart-layout">
        <div>
          <div className="ds-ship-block ds-ship-block-lg">
            <div className="ds-ship-copy">
              {remaining > 0 ? (
                <span>
                  <b>{money(remaining)}</b> {t("drawer.freeFrom")}
                </span>
              ) : (
                <span className="ds-ship-earned">✓ {t("drawer.freeEarned")}</span>
              )}
            </div>
            <div className="ds-ship-progress">
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>

          <CartLines
            lines={lines}
            currency={currency}
            copy={{
              qty: t("qty.label"),
              remove: t("drawer.remove"),
              each: locale === "ar" ? "للوحدة" : "each",
              subscribe: t("pdp.buySave"),
            }}
          />

          <ul className="ds-cart-assurance">
            <li>
              <span className="ds-tick" aria-hidden="true">
                ✓
              </span>
              {locale === "ar"
                ? `توصيل مجاني للطلبات فوق ${money(threshold)}`
                : `Free delivery over ${money(threshold)}`}
            </li>
            <li>
              <span className="ds-tick" aria-hidden="true">
                ✓
              </span>
              {locale === "ar" ? "استلام من متجر دبي مول اليوم" : "Click & collect today at Dubai Mall"}
            </li>
            <li>
              <span className="ds-tick" aria-hidden="true">
                ✓
              </span>
              {locale === "ar" ? "الدفع بالتقسيط عبر تابي وتمارا" : "Pay in 4 with Tabby · Tamara"}
            </li>
          </ul>

          {crossSell.length > 0 && (
            <section className="ds-cart-cross" aria-labelledby="cross-head">
              <div className="ds-sec-head" style={{ marginBlockEnd: 14 }}>
                <div>
                  <h2 id="cross-head" style={{ fontSize: 22 }}>
                    {locale === "ar" ? "يُشترى معه عادةً" : "Often bought with this"}
                  </h2>
                </div>
              </div>
              <div className="ds-grid ds-cols2 ds-grid-cards" data-reveal-group="">
                {crossSell.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    currency={currency}
                    rating={crossRatings.by_product?.[p.id]}
                    saved={savedHandles.has(p.handle)}
                    t={t}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="ds-summary-card">
          <h2>{locale === "ar" ? "طلبك" : "Your order"}</h2>

          <form action={applyCoupon} className="ds-coupon">
            <input
              className="ds-input"
              name="code"
              // keyed on the applied code so Remove actually clears the box: defaultValue only
              // seeds an uncontrolled input on mount, it does not rewrite a value the user typed
              key={promoCode ?? "empty"}
              defaultValue={promoCode ?? ""}
              placeholder={t("coupon.placeholder")}
              aria-label={t("coupon.placeholder")}
            />
            <button className="ds-coupon-btn" type="submit">
              {promoCode ? t("coupon.update") : t("coupon.apply")}
            </button>
          </form>
          {promoCode && (
            <div className="ds-coupon-state">
              <span className="ds-save">
                ✓ {t("coupon.applied")}: {promoCode}
              </span>
              <form action={clearCoupon}>
                <button className="ds-link-btn" type="submit">
                  {t("coupon.remove")}
                </button>
              </form>
            </div>
          )}
          {coupon === "invalid" && (
            <p className="ds-coupon-error" role="alert">
              {t("coupon.invalid")}
            </p>
          )}

          <ul className="ds-summary-lines">
            {lines.map((l) => (
              <li key={l.id}>
                <span>
                  {l.title}
                  {l.variant ? ` — ${l.variant}` : ""} <i>× {l.qty}</i>
                </span>
                <b>{money(l.lineTotal)}</b>
              </li>
            ))}
          </ul>

          <div className="ds-summary-row">
            <span>{t("drawer.subtotal")}</span>
            <b>{money(subtotal)}</b>
          </div>
          {discount > 0 && (
            <div className="ds-summary-row">
              <span>{t("coupon.discount")}</span>
              <b className="ds-save">−{money(discount)}</b>
            </div>
          )}
          <div className="ds-summary-row">
            <span>{locale === "ar" ? "الشحن" : "Shipment"}</span>
            <span className={delivery <= 0 ? "ds-save" : ""}>
              {delivery <= 0
                ? locale === "ar"
                  ? "شحن مجاني"
                  : "Free shipping"
                : money(delivery)}
            </span>
          </div>
          <div className="ds-summary-row ds-total">
            <span>{locale === "ar" ? "المجموع" : "Total"}</span>
            <b>{money(total)}</b>
          </div>
          {tax > 0 && (
            <p className="ds-vat-note">
              {locale === "ar"
                ? `(يشمل ${money(tax)} ضريبة القيمة المضافة)`
                : `(includes ${money(tax)} VAT)`}
            </p>
          )}

          <form action={switchMarket} className="ds-market-form">
            <div className="ds-market">
              <label className="ds-field">
                <span>{locale === "ar" ? "التوصيل إلى" : "Delivering to"}</span>
                <select className="ds-input" name="country_code" defaultValue={country}>
                  {markets.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="ds-coupon-btn ds-market-btn" type="submit">
                {locale === "ar" ? "تغيير السوق" : "Switch"}
              </button>
            </div>
            <p className="ds-market-note">
              {locale === "ar"
                ? "تغيير السوق يغيّر العملة وأسعار التوصيل والضريبة."
                : "Switching changes the currency, delivery fee and VAT."}
            </p>
          </form>

          <form action={checkout} className="ds-checkout-form">
            <input type="hidden" name="country_code" value={country} />
            <p className="ds-opt-label" style={{ marginBlock: "14px 0" }}>
              {locale === "ar" ? "بيانات التوصيل" : "Delivery details"}
            </p>

            <label className="ds-field">
              <span>{t("cart.email")}</span>
              <input
                className="ds-input"
                name="email"
                type="email"
                required
                defaultValue={customer?.email ?? "demo@dr-scent.test"}
                readOnly={Boolean(customer)}
                aria-readonly={Boolean(customer)}
                title={customer ? (locale === "ar" ? "الطلب يُسجَّل على حسابك" : "This order is placed on your account") : undefined}
              />
            </label>

            <div className="ds-field-2">
              <label className="ds-field">
                <span>{t("cart.first")}</span>
                <input className="ds-input" name="first_name" required defaultValue="Demo" />
              </label>
              <label className="ds-field">
                <span>{t("cart.last")}</span>
                <input className="ds-input" name="last_name" required defaultValue="Buyer" />
              </label>
            </div>

            <label className="ds-field">
              <span>{t("cart.address")}</span>
              <input className="ds-input" name="address_1" required defaultValue="Dubai Mall, Fashion Avenue" />
            </label>

            <div className="ds-field-2">
              <label className="ds-field">
                <span>{t("cart.city")}</span>
                <input className="ds-input" name="city" required defaultValue="Dubai" />
              </label>
              <label className="ds-field">
                <span>{t("cart.postal")}</span>
                <input className="ds-input" name="postal_code" defaultValue="00000" />
              </label>
            </div>

            <div className="ds-field-2">
              <label className="ds-field">
                <span>{t("cart.phone")}</span>
                <input className="ds-input" name="phone" defaultValue="+971500000000" />
              </label>
              <label className="ds-field">
                <span>{t("cart.country")}</span>
                <input className="ds-input" value={(markets.find((m) => m.current)?.label ?? country).split(" · ")[0]} readOnly aria-readonly="true" />
              </label>
            </div>

            <p className="ds-opt-label" style={{ marginBlock: "18px 0" }}>
              {locale === "ar" ? "طريقة الدفع" : "Payment method"}
            </p>

            <div className="ds-pay-methods" role="radiogroup" aria-label={locale === "ar" ? "طريقة الدفع" : "Payment method"}>
              {[
                { id: "card", label: locale === "ar" ? "بطاقات الائتمان / الخصم" : "Credit / Debit cards", sub: locale === "ar" ? "ادفع بالبطاقة" : "Pay by card", on: false },
                { id: "apple", label: "Apple Pay", sub: null, on: false },
                { id: "google", label: "Google Pay", sub: null, on: false },
                { id: "tabby", label: locale === "ar" ? "الدفع لاحقاً مع تابي" : "Pay later with Tabby", sub: locale === "ar" ? "٤ أقساط" : "4 instalments", on: false },
                { id: "tamara", label: "Tamara", sub: locale === "ar" ? "قسّمها على ٣ دفعات" : "Split in 3", on: false },
                { id: "cod", label: locale === "ar" ? "الدفع عند الاستلام" : "Cash on delivery", sub: null, on: true },
              ].map((m) => (
                <label key={m.id} className={`ds-pay-method${m.on ? "" : " is-off"}`}>
                  <input type="radio" name="payment" value={m.id} defaultChecked={m.on} disabled={!m.on} />
                  <span className="ds-pay-dot" aria-hidden="true" />
                  <span className="ds-pay-text">
                    <b>{m.label}</b>
                    {m.sub && <i>{m.sub}</i>}
                  </span>
                  {!m.on && <em className="ds-pay-soon">{locale === "ar" ? "قريباً" : "Soon"}</em>}
                </label>
              ))}
            </div>

            <label className="ds-terms">
              <input type="checkbox" name="terms" required />
              <span>
                {locale === "ar" ? "أوافق على " : "I agree to "}
                <Link href="/terms">{locale === "ar" ? "الشروط والأحكام" : "terms and conditions"}</Link> *
              </span>
            </label>

            <button className="ds-btn ds-btn-gold ds-btn-block ds-place-order" type="submit">
              {t("cart.place")} · {money(total)}
            </button>

            <p className="ds-secure">
              <span aria-hidden="true">🔒</span>{" "}
              {locale === "ar"
                ? "دفع آمن — تُشفَّر معلومات الدفع لديك وتُحمى بتقنية SSL."
                : "Secure payment — your payment information is encrypted and protected using SSL technology."}
            </p>

            <p className="ds-fineprint">
              {locale === "ar"
                ? "تُستخدم بياناتك الشخصية لمعالجة طلبك ودعم تجربتك عبر هذا الموقع، ولأغراض أخرى موضّحة في سياسة الخصوصية."
                : "Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy."}
            </p>
          </form>
        </aside>
      </div>
    </div>
  )
}
