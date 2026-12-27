import type { Metadata } from "next"
import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import { listProducts, lowestPrice, money, payIn4 } from "@/lib/catalog"
import { ProductCard } from "@/components/ProductCard"
import { getGlobalReviews } from "@/lib/catalog"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"

export const instant = false

/* The title follows the visitor's language — a hardcoded English title was the last English
   island on this page once the body started coming from the dictionary. */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return { title: translator(locale)("subscribe.metaTitle") }
}

/** Subscribe & Save: real products, price shown with the 15% saving computed from the live amount. */
export default async function SubscribePage() {
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const saved = new Set(wishlist)
  const currency = region.currency_code ?? "aed"
  const [products, reviews] = await Promise.all([
    listProducts(region.id, { limit: 60 }),
    getGlobalReviews(),
  ])

  /* Subscribe & Save only makes sense for what gets used up: the aroma oils and humidifier oils
     that refill a device. Sprays, aerosols, devices and one-off bundles are excluded — listing them
     under a monthly-delivery promise was a mixed message. */
  const REFILLABLE = /aroma-oil|humidifier-oil|humidifer-oil|premium-diffuser-oil|car-diffuser-oil/
  const refills = products.filter((p) => REFILLABLE.test(p.handle))
  const shown = (refills.length ? refills : products).slice(0, 8)

  const first = shown[0]
  const firstPrice = first ? lowestPrice(first) : null
  const subscribedPrice =
    firstPrice !== null ? Math.round(firstPrice * 0.85 * 100) / 100 : null
  const firstInstalment = firstPrice !== null ? payIn4(firstPrice) : null

  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <h2>{t("subscribe.title")}</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 6 }}>{t("subscribe.intro")}</p>
          </div>
        </div>

        <div className="ds-panel" style={{ marginBottom: 32 }}>
          <div className="ds-stock-list">
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div>
                <b>{t("subscribe.perk1")}</b>
                <small>{t("subscribe.perk1Sub")}</small>
              </div>
              <span className="ds-end">{t("subscribe.perk1End")}</span>
            </div>
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div>
                <b>{t("subscribe.perk2")}</b>
                <small>{t("subscribe.perk2Sub")}</small>
              </div>
              {/* the currency comes from the active market, not a hardcoded AED */}
              <span className="ds-end">{money(0, currency)}</span>
            </div>
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div>
                <b>{t("subscribe.perk3")}</b>
                <small>{t("subscribe.perk3Sub")}</small>
              </div>
              <span className="ds-end">{t("subscribe.perk3End")}</span>
            </div>
          </div>
        </div>

        <div className="ds-grid ds-cols4">
          {shown.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              rating={reviews.by_product?.[p.id]}
              saved={saved.has(p.handle)}
              t={t}
            />
          ))}
        </div>

        {first && (
          <>
            <p className="ds-muted" style={{ fontSize: 13, marginTop: 14 }}>
              {t("subscribe.onlyRefills")}
            </p>
            <div className="ds-panel" style={{ marginTop: 18 }}>
              <p style={{ color: "var(--muted)", fontSize: 14 }}>
                {t("subscribe.exampleLead")} {money(firstPrice, currency)} {t("subscribe.exampleBecomes")}{" "}
                {money(subscribedPrice, currency)} {t("subscribe.exampleTail")}{" "}
                {money(firstInstalment, currency)} {t("subscribe.exampleTabby")}
              </p>
              <Link className="ds-btn ds-btn-gold" href={`/product/${first.handle}`} style={{ marginTop: 14 }}>
                {t("subscribe.cta")}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
