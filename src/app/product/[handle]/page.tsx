import Link from "next/link"
import { notFound } from "next/navigation"
import { getProductByHandle, money } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { getAvailability, getProductReviews, payIn4 } from "@/lib/catalog"
import { PdpBuy } from "@/components/PdpBuy"
import { ReviewForm } from "@/components/ReviewForm"
import { Stars } from "@/components/ProductCard"

export const instant = false

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const region = await getActiveRegion()
  const currency = region.currency_code ?? "aed"

  const product = await getProductByHandle(handle, region.id)
  if (!product) notFound()

  const [{ reviews, summary }, availability] = await Promise.all([
    getProductReviews(product.id),
    product.variants?.[0] ? getAvailability(product.variants[0].id) : Promise.resolve(null),
  ])

  const variants = (product.variants ?? []).map((v: any) => ({
    id: v.id,
    title: v.title ?? "Standard",
    amount: v.calculated_price?.calculated_amount ?? null,
    inStock: true, // availability is enforced by the backend at add-to-cart; Store API hides the number
  }))

  const price = variants.find((v) => v.amount !== null)?.amount ?? null
  const category = (product as unknown as { metadata?: { category?: string } }).metadata?.category
  const images = (product.images ?? []).map((i: any) => i.url).filter(Boolean)
  const hero = product.thumbnail ?? images[0] ?? null

  return (
    <>
      <div className="ds-section" style={{ paddingTop: 24, paddingBottom: 0 }}>
        <div className="ds-wrap">
          <Link className="ds-back-btn" href="/shop">
            ← Back to shop
          </Link>

          <div className="ds-pd-grid" style={{ marginTop: 20 }}>
            <div className="ds-pd">
              <div className="ds-pd-art">
                {category && <span className="ds-badge ds-badge-gold">{category}</span>}
                {hero ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="ds-art-img" src={hero} alt={product.title} />
                ) : (
                  <span className="ds-badge">No image</span>
                )}
              </div>
              {images.length > 1 && (
                <div className="ds-pd-thumbs">
                  {images.slice(0, 5).map((src: string, i: number) => (
                    <div className={`ds-thumb${i === 0 ? " ds-active" : ""}`} key={src}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`${product.title} view ${i + 1}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h1 style={{ fontSize: "clamp(28px,4vw,40px)", marginBottom: 10 }}>{product.title}</h1>

              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <Stars value={summary.average} count={summary.count} />
                {summary.count > 0 && (
                  <a href="#reviews" className="ds-link-btn">
                    Read {summary.count} review{summary.count === 1 ? "" : "s"}
                  </a>
                )}
              </div>

              <p className="ds-desc" style={{ marginBottom: 20 }}>
                {(product as unknown as { description?: string }).description ??
                  `${category ?? "Fragrance"} from the Dr. Scent collection. Stock, price and reviews on this page come straight from the live catalogue.`}
              </p>

              <div className="ds-price-row" style={{ marginBottom: 6 }}>
                <span className="ds-price" style={{ fontSize: 28 }}>
                  {money(price, currency)}
                </span>
              </div>
              {typeof price === "number" && (
                <p className="ds-sub-note" style={{ marginBottom: 18 }}>
                  or 4 interest-free payments of {money(payIn4(price), currency)} with Tabby · Tamara
                </p>
              )}

              <PdpBuy variants={variants} currency={currency} />

              <p className="ds-opt-label" style={{ marginTop: 26 }}>
                Check your store
              </p>
              <div className="ds-stock-list">
                {(availability?.locations ?? []).map((l) => (
                  <div className="ds-stock-row" key={l.id}>
                    <span className="ds-pin">📍</span>
                    <div>
                      <b>{l.name}</b>
                      <small>
                        {l.city ?? "—"} · {l.pickup ? "Click & collect" : "Ships from warehouse"}
                      </small>
                    </div>
                    <span className="ds-end">
                      <span className={`ds-dot ${l.available > 0 ? "ds-g" : ""}`} />
                      {l.available > 0 ? `${l.available} in stock` : "Out of stock"}
                    </span>
                  </div>
                ))}
                {!availability?.locations?.length && (
                  <p style={{ color: "var(--muted)", fontSize: 14 }}>
                    Stock is not tracked for this item yet.
                  </p>
                )}
              </div>

              <ul className="ds-feature-list" style={{ marginTop: 24 }}>
                <li><span className="ds-tick">✓</span><span>Free GCC delivery over AED 250</span></li>
                <li><span className="ds-tick">✓</span><span>Subscribe &amp; Save 15% on every refill</span></li>
                <li><span className="ds-tick">✓</span><span>Collect today from Dr. Scent Store — Dubai Mall</span></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- REVIEWS ---------------- */}
      <div className="ds-section" id="reviews">
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div>
              <p className="ds-eyebrow">What owners say</p>
              <h2>Reviews</h2>
            </div>
          </div>

          <div className="ds-split">
            <div className="ds-panel">
              <div className="ds-rating-summary">
                <div className="ds-big-score">{summary.average || "—"}</div>
                <div>
                  <Stars value={summary.average || 0} showValue={false} />
                  <p style={{ color: "var(--muted)", fontSize: 13 }}>
                    {summary.count} review{summary.count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const n = summary.distribution?.[star] ?? 0
                  const pct = summary.count ? Math.round((n / summary.count) * 100) : 0
                  return (
                    <div className="ds-bar-row" key={star}>
                      <span>{star} ★</span>
                      <div className="ds-bar">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                      <span>{n}</span>
                    </div>
                  )
                })}
              </div>

              <ReviewForm productId={product.id} productHandle={product.handle} />
            </div>

            <div className="ds-review-grid">
              {reviews.map((r) => (
                <div className="ds-review" key={r.id}>
                  <Stars value={r.rating} showValue={false} />
                  {r.title && <b style={{ display: "block", marginTop: 8 }}>{r.title}</b>}
                  {r.body && <p>{r.body}</p>}
                  <div className="ds-review-who">
                    <span className="ds-avatar">{r.customer_name.slice(0, 1).toUpperCase()}</span>
                    <b>{r.customer_name}</b>
                    <span>{r.verified_purchase ? "Verified purchase" : "Customer review"}</span>
                  </div>
                </div>
              ))}
              {!reviews.length && (
                <div className="ds-review">
                  <p>No reviews yet. Yours would be the first.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
