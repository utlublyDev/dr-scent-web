import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import {
  getAvailability,
  getCategories,
  getGlobalReviews,
  listProducts,
  lowestPrice,
  money,
  payIn4,
} from "@/lib/catalog"
import { ProductCard, Stars } from "@/components/ProductCard"
import { Quiz } from "@/components/Quiz"

export const instant = false

export default async function Home() {
  const region = await getActiveRegion()
  const currency = region.currency_code ?? "aed"

  const [products, categories, reviews] = await Promise.all([
    listProducts(region.id, { limit: 12 }),
    getCategories(),
    getGlobalReviews(),
  ])

  const featured = products[0]
  const featuredVariant = featured?.variants?.[0]
  const availability = featuredVariant ? await getAvailability(featuredVariant.id) : null
  const featuredPrice = featured ? lowestPrice(featured) : null

  const grid = products.slice(0, 4)

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <div className="ds-hero">
        <div className="ds-wrap ds-hero-grid">
          <div>
            <p className="ds-eyebrow">Smart scenting, reimagined</p>
            <h1>
              <span>Your space,</span>
              <br />
              <em>signature scent.</em>
            </h1>
            <p className="ds-sub">
              Pair in under 60 seconds, spray from your phone, and never run dry — refills arrive
              before you need them, across all six GCC markets.
            </p>
            <div className="ds-hero-ctas">
              <Link className="ds-btn ds-btn-gold" href="/shop">
                Shop bestsellers
              </Link>
              <Link className="ds-btn ds-btn-ghost" href="/device">
                ▶ Try Spray Now
              </Link>
            </div>
            <div className="ds-hero-proof">
              <div className="ds-proof">
                <b>{reviews.summary.average ? `${reviews.summary.average} ★` : "— ★"}</b>
                <span>
                  {reviews.summary.count
                    ? `${reviews.summary.count} reviews from our customers`
                    : "Be the first to review"}
                </span>
              </div>
              <div className="ds-proof">
                <b>&lt; 60s</b>
                <span>QR pairing, no password</span>
              </div>
              <div className="ds-proof">
                <b>6</b>
                <span>GCC regions, one account</span>
              </div>
            </div>
          </div>

          <div className="ds-hero-visual">
            <div className="ds-hero-ring" />
            {availability?.locations?.[0] && (
              <div className="ds-float-chip ds-fc1">
                🟢 <span>{availability.locations[0].name} · In stock</span>
                <small>
                  {availability.locations[0].available} available
                  {availability.locations[0].pickup ? " · click &amp; collect" : ""}
                </small>
              </div>
            )}

            <div className="ds-hero-card">
              <div className="ds-art">
                {featured?.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="ds-art-img" src={featured.thumbnail} alt={featured.title} />
                ) : null}
              </div>
              <h3>{featured?.title ?? "Dr. Scent"}</h3>
              <div className="ds-stars">
                ★★★★★{" "}
                <span style={{ color: "var(--muted)", letterSpacing: 0 }}>
                  {reviews.summary.average || "—"} ({reviews.summary.count})
                </span>
              </div>
              <p className="ds-price">{money(featuredPrice, currency)}</p>
              {featured && (
                <Link className="ds-btn ds-btn-gold ds-btn-block" href={`/product/${featured.handle}`}>
                  View product
                </Link>
              )}
            </div>

            <div className="ds-float-chip ds-fc2">
              📦 <span>Free GCC delivery</span>
              <small>On orders over AED 250</small>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- BESTSELLERS ---------------- */}
      <div className="ds-section" style={{ paddingTop: 8 }}>
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div>
              <p className="ds-eyebrow">The catalogue</p>
              <h2>Loved across the Gulf</h2>
            </div>
            <Link className="ds-link-btn" href="/shop">
              View all →
            </Link>
          </div>

          <div className="ds-chips" style={{ marginBottom: 24 }}>
            <Link className="ds-chip ds-active" href="/shop">
              All
            </Link>
            {categories.map((c) => (
              <Link key={c.id} className="ds-chip" href={`/shop?cat=${c.handle}`}>
                {c.name}
              </Link>
            ))}
          </div>

          <div className="ds-grid ds-cols4">
            {grid.map((p) => (
              <ProductCard key={p.id} product={p} currency={currency} />
            ))}
          </div>
        </div>
      </div>

      {/* ---------------- SCENT FINDER ---------------- */}
      <div className="ds-section" style={{ paddingTop: 0 }}>
        <div className="ds-wrap">
          <Quiz categories={categories.map((c) => ({ handle: c.handle, name: c.name }))} />
        </div>
      </div>

      {/* ---------------- SUBSCRIBE + COLLECT ---------------- */}
      <div className="ds-section" style={{ paddingTop: 0 }}>
        <div className="ds-wrap ds-split">
          <div className="ds-panel">
            <p className="ds-eyebrow">Never run dry</p>
            <h2 style={{ fontSize: 28, margin: "8px 0 12px" }}>Save 15% on refills</h2>
            <p style={{ color: "var(--muted)", marginBottom: 20 }}>
              Subscribe to the oil your device already loves and we ship it before the bottle runs
              out. Pause, skip or cancel from your account — no calls, no fees.
            </p>
            <ul className="ds-feature-list">
              <li><span className="ds-tick">✓</span><span>15% off every refill, automatically</span></li>
              <li><span className="ds-tick">✓</span><span>Free delivery in all six GCC markets</span></li>
              <li><span className="ds-tick">✓</span><span>Swap scents any time</span></li>
            </ul>
            <Link className="ds-btn ds-btn-gold" href="/subscribe" style={{ marginTop: 18 }}>
              Start a subscription
            </Link>
          </div>

          <div className="ds-panel">
            <p className="ds-eyebrow">Click &amp; collect today</p>
            <h2 style={{ fontSize: 28, margin: "8px 0 12px" }}>Live stock, real stores</h2>
            <p style={{ color: "var(--muted)", marginBottom: 16 }}>
              {featured?.title ?? "This product"} — availability straight from the inventory ledger.
            </p>
            <div className="ds-stock-list">
              {(availability?.locations ?? []).map((l) => (
                <div className="ds-stock-row" key={l.id}>
                  <span className="ds-pin">📍</span>
                  <div>
                    <b>{l.name}</b>
                    <small>
                      {l.city ?? "—"} · {l.pickup ? "Collect in store" : "Ships from warehouse"}
                    </small>
                  </div>
                  <span className="ds-end">
                    <span className={`ds-dot ${l.available > 0 ? "ds-g" : ""}`} />
                    {l.available > 0 ? `${l.available} in stock` : "Out of stock"}
                  </span>
                </div>
              ))}
              {!availability?.locations?.length && (
                <p style={{ color: "var(--muted)" }}>Stock is not tracked for this item yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- REVIEWS ---------------- */}
      <div className="ds-section" style={{ paddingTop: 0 }}>
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div>
              <p className="ds-eyebrow">Social proof</p>
              <h2>Rated by the Gulf</h2>
            </div>
          </div>

          <div className="ds-split">
            <div className="ds-panel">
              <p className="ds-eyebrow">Overall</p>
              <div className="ds-rating-summary">
                <div className="ds-big-score">{reviews.summary.average || "—"}</div>
                <div>
                  <Stars value={reviews.summary.average || 0} showValue={false} />
                  <p style={{ color: "var(--muted)", fontSize: 13 }}>
                    {reviews.summary.count} published review{reviews.summary.count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
                Every review below is a real row in the reviews table; verified badges mean the
                reviewer&apos;s email matched a real order for that product.
              </p>
            </div>

            <div className="ds-review-grid">
              {reviews.latest.slice(0, 4).map((r) => (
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
              {!reviews.latest.length && (
                <div className="ds-review">
                  <p>No reviews published yet — the first one will appear here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- CATEGORIES ---------------- */}
      <div className="ds-section" style={{ paddingTop: 0, paddingBottom: 64 }}>
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div>
              <p className="ds-eyebrow">Browse</p>
              <h2>Diffusers, oils &amp; refills</h2>
            </div>
          </div>
          <div className="ds-grid ds-cols4">
            {categories.map((c) => {
              const count = products.filter(
                (p) =>
                  ((p as unknown as { metadata?: { category?: string } }).metadata?.category ?? "")
                    .toLowerCase()
                    .replace(/\s+/g, "-")
                    .includes(c.handle.replace(/-/g, "-").split("-")[0])
              ).length
              return (
                <Link key={c.id} className="ds-card" href={`/shop?cat=${c.handle}`} style={{ padding: 24 }}>
                  <h3 style={{ fontSize: 18, marginBottom: 6 }}>{c.name}</h3>
                  <p className="ds-notes">{count} products in this catalogue page</p>
                  <span className="ds-link-btn">Shop →</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
