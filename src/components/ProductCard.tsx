import Link from "next/link"
import { lowestPrice, money, payIn4, type Product } from "@/lib/catalog"

export type Rating = { count: number; average: number } | undefined

export function Stars({ value, count, showValue = true }: { value: number; count?: number; showValue?: boolean }) {
  const full = Math.round(value)
  return (
    <div className="ds-rating-row">
      <span className="ds-stars" aria-label={`${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= full ? "" : "ds-dim"}>
            ★
          </span>
        ))}
      </span>
      {showValue && <b style={{ color: "#fff" }}>{value.toFixed(1)}</b>}
      {typeof count === "number" && <span>({count})</span>}
    </div>
  )
}

/**
 * Product card, faithful to the mockup's card anatomy:
 *   art frame -> badge -> rating -> title -> sub-label -> price -> subscribe note -> add / wish
 * Every value is real catalogue data; nothing is synthesised.
 */
export function ProductCard({
  product,
  currency,
  rating,
}: {
  product: Product
  currency: string
  rating?: Rating
}) {
  const price = lowestPrice(product)
  const variant = product.variants?.[0]
  const category = (product as unknown as { metadata?: { category?: string } }).metadata?.category
  const image = product.thumbnail ?? product.images?.[0]?.url ?? null

  return (
    <article className="ds-card">
      <Link href={`/product/${product.handle}`} className="ds-card-art" aria-label={`View ${product.title}`}>
        {category && <span className="ds-badge ds-badge-gold">{category}</span>}
        <span className="ds-art-wrap">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ds-art-img" src={image} alt={product.title} loading="lazy" />
          ) : (
            <span className="ds-badge">{product.title.slice(0, 2).toUpperCase()}</span>
          )}
        </span>
      </Link>

      <div className="ds-card-body">
        {rating && rating.count > 0 ? (
          <Stars value={rating.average} count={rating.count} />
        ) : (
          <div className="ds-rating-row">
            <span style={{ color: "var(--faint)" }}>No reviews yet</span>
          </div>
        )}

        <h3>
          <Link href={`/product/${product.handle}`}>{product.title}</Link>
        </h3>

        <p className="ds-notes">
          {(product as unknown as { metadata?: { category?: string } }).metadata?.category ?? "Fragrance"}
          {variant?.title ? ` · ${variant.title}` : ""}
        </p>

        <div className="ds-price-row">
          <span className="ds-price">{money(price, currency)}</span>
        </div>

        {typeof price === "number" && (
          <p className="ds-sub-note">
            or 4 × {money(payIn4(price), currency)} with Tabby · Tamara
          </p>
        )}

        <div className="ds-card-actions">
          <Link className="ds-btn ds-btn-gold" href={`/product/${product.handle}`}>
            Add to cart
          </Link>
          <button className="ds-icon-btn" aria-label="Save to wishlist">
            ♥
          </button>
        </div>
      </div>
    </article>
  )
}
