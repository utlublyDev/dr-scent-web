import Link from "next/link"
import { lowestPrice, money, payIn4, type Product } from "@/lib/catalog"
import type { T } from "@/lib/i18n"
import { ProductStage } from "./ProductStage"
import { QuickAdd } from "./QuickAdd"
import { WishButton } from "./WishButton"
import { QuickViewButton } from "./QuickView"

export type Rating = { count: number; average: number } | undefined

export function Stars({
  value,
  count,
  showValue = true,
  reviewsLabel,
}: {
  value: number
  count?: number
  showValue?: boolean
  reviewsLabel?: string
}) {
  const full = Math.round(value)
  return (
    <div className="ds-rating-row">
      <span className="ds-stars" aria-label={`${value} / 5`} role="img">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= full ? "" : "ds-dim"}>
            ★
          </span>
        ))}
      </span>
      {showValue && <b>{value.toFixed(1)}</b>}
      {typeof count === "number" && count > 0 && (
        <span>
          ({count} {reviewsLabel ?? ""})
        </span>
      )}
    </div>
  )
}

/**
 * Product card, faithful to the mockup's anatomy:
 *   art stage -> category badge -> wish -> rating -> title -> notes -> price -> add
 * Every value is real catalogue data; nothing is synthesised.
 */
export function ProductCard({
  product,
  currency,
  rating,
  saved = false,
  t,
  priority = false,
}: {
  product: Product
  currency: string
  rating?: Rating
  saved?: boolean
  t: T
  priority?: boolean
}) {
  const price = lowestPrice(product)
  const variant = product.variants?.[0]
  const meta = (product as unknown as { metadata?: { category?: string } }).metadata
  const original = variant?.calculated_price?.original_amount ?? null
  const onSale = typeof original === "number" && typeof price === "number" && original > price
  const href = `/product/${product.handle}`

  return (
    <article className="ds-card" data-reveal="">
      <div className="ds-card-art">
        <Link href={href} className="ds-card-art-link" aria-label={product.title} tabIndex={-1}>
          <span className="ds-stage-glow" aria-hidden="true" />
          <ProductStage handle={product.handle} fallback={product.thumbnail} alt={product.title} priority={priority} />
        </Link>
        {meta?.category && <span className="ds-badge ds-badge-gold ds-card-badge">{meta.category}</span>}
        <WishButton
          handle={product.handle}
          saved={saved}
          saveLabel={t("card.save")}
          savedLabel={t("card.saved")}
        />
        <QuickViewButton
          handle={product.handle}
          label={product.title}
          copy={{
            title: t("qv.title"),
            details: t("qv.details"),
            add: t("card.add"),
            adding: t("card.adding"),
            added: t("card.added"),
            stock: t("qv.stock"),
            outOfStock: t("qv.outOfStock"),
            inStock: t("qv.inStock"),
            format: t("qv.sku"),
            sku: t("qv.sku"),
            close: t("qv.close"),
            reviews: t("qv.reviews"),
            reviewsNone: t("review.none"),
            error: t("qv.none"),
          }}
        />
      </div>

      <div className="ds-card-body">
        {rating && rating.count > 0 ? (
          <Stars value={rating.average} count={rating.count} reviewsLabel={t("review.reviews")} />
        ) : (
          <div className="ds-rating-row ds-rating-empty">
            <span className="ds-stars" aria-hidden="true">
              ★★★★★
            </span>
            <span>{t("review.none")}</span>
          </div>
        )}

        <h3>
          <Link href={href}>{product.title}</Link>
        </h3>

        <p className="ds-notes">{variant?.title ? variant.title : meta?.category ?? ""}</p>

        <div className="ds-price-row">
          <span className="ds-price">{money(price, currency)}</span>
          {onSale && <span className="ds-price-old">{money(original, currency)}</span>}
        </div>

        <div className="ds-card-actions">
          <QuickAdd
            variantId={variant?.id}
            label={t("card.add")}
            addingLabel={t("card.adding")}
            addedLabel={t("card.added")}
          />
        </div>
      </div>
    </article>
  )
}
