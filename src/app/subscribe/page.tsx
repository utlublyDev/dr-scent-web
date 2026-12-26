import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import { listProducts, lowestPrice, money, payIn4 } from "@/lib/catalog"
import { ProductCard } from "@/components/ProductCard"
import { getGlobalReviews } from "@/lib/catalog"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"

export const instant = false
export const metadata = { title: "Subscribe & Save — Dr. Scent" }

/** Subscribe & Save: real products, price shown with the 15% saving computed from the live amount. */
export default async function SubscribePage() {
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const saved = new Set(wishlist)
  const currency = region.currency_code ?? "aed"
  const [products, reviews] = await Promise.all([
    listProducts(region.id, { limit: 12 }),
    getGlobalReviews(),
  ])

  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <p className="ds-eyebrow">Never run dry</p>
            <h2>Subscribe &amp; Save 15%</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 6 }}>
              Pick a scent, choose monthly delivery, cancel any time.
            </p>
          </div>
        </div>

        <div className="ds-panel" style={{ marginBottom: 32 }}>
          <div className="ds-stock-list">
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div><b>15% off every refill</b><small>Applied automatically at checkout</small></div>
              <span className="ds-end">Save 15%</span>
            </div>
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div><b>Free delivery</b><small>All six GCC markets</small></div>
              <span className="ds-end">AED 0</span>
            </div>
            <div className="ds-stock-row">
              <span className="ds-pin">✓</span>
              <div><b>Pause or swap any time</b><small>No fees, no calls</small></div>
              <span className="ds-end">Flexible</span>
            </div>
          </div>
        </div>

        <div className="ds-grid ds-cols4">
          {products.slice(0, 8).map((p) => (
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

        <div className="ds-panel" style={{ marginTop: 32 }}>
          <p className="ds-eyebrow">How the price works</p>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            Example: a {money(lowestPrice(products[0]), currency)} oil becomes{" "}
            {money(lowestPrice(products[0]) !== null ? Math.round((lowestPrice(products[0]) as number) * 0.85 * 100) / 100 : null, currency)}{" "}
            per delivery on subscription — or 4 payments of{" "}
            {money(payIn4((lowestPrice(products[0]) as number) ?? 0), currency)} on the first order with Tabby.
          </p>
          <Link className="ds-btn ds-btn-gold" href={`/product/${products[0]?.handle ?? ""}`} style={{ marginTop: 14 }}>
            Start with this scent
          </Link>
        </div>
      </div>
    </div>
  )
}
