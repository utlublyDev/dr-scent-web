import Link from "next/link"
import { checkout, getCart } from "@/lib/cart"
import { getActiveRegion } from "@/lib/region"
import { getLocale, translator } from "@/lib/i18n"
import { getCategories, listProducts, getGlobalReviews } from "@/lib/catalog"
import { getWishlist } from "@/lib/wishlist"
import { ProductCard } from "@/components/ProductCard"
import { artFor } from "@/components/ProductStage"
import { CartLines } from "@/components/CartLines"
import type { DrawerLine } from "@/components/CartDrawer"

// live commerce data — never prerender this route (Next 16 cacheComponents)
export const instant = false

const FREE_OVER: Record<string, number> = { aed: 250, sar: 250, qar: 250, kwd: 20, bhd: 25, omr: 25 }

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const [locale, cart, region, wishlist] = await Promise.all([
    getLocale(),
    getCart(),
    getActiveRegion(),
    getWishlist(),
  ])
  const t = translator(locale)
  const currency = cart?.currency_code ?? region.currency_code ?? "aed"

  const money = (n: number) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)

  if (!cart || !cart.items?.length) {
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

  const lines: DrawerLine[] = cart.items.map((item) => {
    const handle = item.product_handle ?? item.product?.handle ?? ""
    const art = artFor(handle)
    const unit = item.unit_price ?? 0
    return {
      id: item.id,
      handle,
      title: item.product_title ?? item.title ?? "",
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
  const subtotal = cart.item_subtotal ?? cart.subtotal ?? lines.reduce((s, l) => s + l.lineTotal, 0)
  const threshold = FREE_OVER[currency.toLowerCase()] ?? 250
  const remaining = Math.max(0, threshold - subtotal)
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100))
  const country = (region.countries?.[0]?.iso_2 ?? "ae").toLowerCase()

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
          <p className="ds-eyebrow">{t("nav.cart")}</p>
          <h1>{t("cart.title")}</h1>
          <p className="ds-muted">
            {lines.length} {lines.length === 1 ? t("cart.lineOne") : t("cart.lines")} · {units}{" "}
            {units === 1 ? t("cart.unitOne") : t("cart.units")} · {currency.toUpperCase()}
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
                  <p className="ds-eyebrow">{locale === "ar" ? "أكمل التجربة" : "Complete the ritual"}</p>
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
          <h2>{t("cart.summary")}</h2>

          <div className="ds-summary-row">
            <span>
              {t("drawer.subtotal")} · {units} {units === 1 ? t("cart.unitOne") : t("cart.units")}
            </span>
            <b>{money(subtotal)}</b>
          </div>
          <div className="ds-summary-row">
            <span>{locale === "ar" ? "التوصيل" : "Delivery"}</span>
            <span className={remaining > 0 ? "" : "ds-save"}>
              {remaining > 0
                ? locale === "ar"
                  ? "يُحسب عند الدفع"
                  : "Calculated at checkout"
                : locale === "ar"
                  ? "مجاني"
                  : "Free"}
            </span>
          </div>
          <div className="ds-summary-row ds-total">
            <span>{locale === "ar" ? "المجموع" : "Total"}</span>
            <b>{money(subtotal)}</b>
          </div>

          <form action={checkout} className="ds-checkout-form">
            <p className="ds-opt-label" style={{ marginBlock: "14px 0" }}>
              {locale === "ar" ? "بيانات التوصيل" : "Delivery details"}
            </p>

            <label className="ds-field">
              <span>{t("cart.email")}</span>
              <input className="ds-input" name="email" type="email" required defaultValue="demo@dr-scent.test" />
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
                <input className="ds-input" name="country_code" required defaultValue={country} maxLength={2} />
              </label>
            </div>

            <button className="ds-btn ds-btn-gold ds-btn-block ds-place-order" type="submit">
              {t("cart.place")} · {money(subtotal)}
            </button>

            <p className="ds-fineprint">{t("cart.demoNote")}</p>

            <div className="ds-pay-row" aria-label="Payment methods">
              <span>Tabby</span>
              <span>Tamara</span>
              <span>Visa</span>
              <span>Mastercard</span>
              <span>COD</span>
            </div>
          </form>
        </aside>
      </div>
    </div>
  )
}
