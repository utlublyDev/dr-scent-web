import Link from "next/link"
import type { Metadata } from "next"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlistProducts, getWishlist } from "@/lib/wishlist"
import { getGlobalReviews } from "@/lib/catalog"
import { getActiveRegion } from "@/lib/region"
import { ProductCard } from "@/components/ProductCard"

export const instant = false

export const metadata: Metadata = { title: "Saved — Dr. Scent" }

/**
 * Saved items.
 *
 * The wishlist is an httpOnly cookie of product handles, so this page renders real catalogue
 * products — live price for the active market, real stock, real ratings — and needs no account.
 * Anything that has since been unpublished simply drops out instead of showing a ghost row.
 */
export default async function WishlistPage() {
  const [locale, region, handles, wishlist] = await Promise.all([
    getLocale(),
    getActiveRegion(),
    getWishlistProducts(),
    getWishlist(),
  ])
  const t = translator(locale)
  const currency = region.currency_code ?? "aed"
  const reviews = await getGlobalReviews()
  const saved = new Set(wishlist)

  return (
    <div className="ds-wrap">
      <div className="ds-cart-head">
        <div>
          <p className="ds-eyebrow">{t("nav.wishlist")}</p>
          <h1>{t("wish.title")}</h1>
          <p className="ds-muted">
            {handles.length} {handles.length === 1 ? t("cart.unitOne") : t("cart.units")} ·{" "}
            {currency.toUpperCase()}
          </p>
        </div>
        <Link className="ds-link-btn" href="/shop">
          <span aria-hidden="true">←</span> {t("cart.continue")}
        </Link>
      </div>

      {handles.length === 0 ? (
        <div className="ds-empty ds-empty-wide ds-cart-empty" data-reveal-single="">
          <div className="ds-big" aria-hidden="true">
            ♡
          </div>
          <h4>{t("wish.empty")}</h4>
          <p>{t("wish.emptySub")}</p>
          <Link className="ds-btn ds-btn-gold" href="/shop">
            {t("drawer.browse")}
          </Link>
        </div>
      ) : (
        <div className="ds-grid ds-cols4 ds-grid-cards ds-wish-grid" data-reveal-group="">
          {handles.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              rating={reviews.by_product?.[p.id]}
              saved={saved.has(p.handle)}
              t={t}
              priority={i < 4}
            />
          ))}
        </div>
      )}
    </div>
  )
}
