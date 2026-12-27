import Link from "next/link"
import { notFound } from "next/navigation"
import { getProductByHandle, money } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { getAvailability, getProductReviews, payIn4 } from "@/lib/catalog"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"
import { PdpBuy } from "@/components/PdpBuy"
import { ProductStage } from "@/components/ProductStage"
import { Stars, ProductCard } from "@/components/ProductCard"
import { WishButton } from "@/components/WishButton"
import { listProducts, getGlobalReviews } from "@/lib/catalog"

export const instant = false

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ stars?: string }>
}) {
  const { handle } = await params
  const { stars } = await searchParams
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const currency = region.currency_code ?? "aed"

  const product = await getProductByHandle(handle, region.id)
  if (!product) notFound()

  const [{ reviews, summary }, availability, siblings, globalReviews] = await Promise.all([
    getProductReviews(product.id),
    product.variants?.[0] ? getAvailability(product.variants[0].id) : Promise.resolve(null),
    listProducts(region.id, { limit: 8 }),
    getGlobalReviews(),
  ])

  const variants = (product.variants ?? []).map((v) => ({
    id: v.id,
    title: v.title ?? "Standard",
    amount: v.calculated_price?.calculated_amount ?? null,
    inStock: true,
  }))

  const price = variants.find((v) => v.amount !== null)?.amount ?? null
  const original = product.variants?.[0]?.calculated_price?.original_amount ?? null
  const onSale = typeof original === "number" && typeof price === "number" && original > price
  const category = (product as unknown as { metadata?: { category?: string } }).metadata?.category
  const images = (product.images ?? []).map((i) => i.url).filter(Boolean)
  /* Catalogue copy first; the shop has no description field filled in, so the fallback is a
     dictionary string — an English fallback would leak English into every Arabic product page. */
  const description =
    product.description ??
    (locale === "ar"
      ? t("pdp.descFallback")
      : `${category ?? "Fragrance"} ${t("pdp.descSuffix")}`)

  /* Detail rows are read off the record, never written by hand: the option value Medusa stores
     ("Standard"), the variant SKU, the live availability total and the category the product sits
     in. A row whose value is missing is not rendered at all. */
  const sku = product.variants?.[0]?.sku ?? null
  const format = (product.options ?? [])[0]?.values?.[0]?.value ?? null
  const stockTotal = availability?.locations?.reduce((n, l) => n + l.available, 0) ?? 0
  const detailRows: { k: string; v: string }[] = [
    { k: t("pdp.detailCategory"), v: category ?? "" },
    { k: t("pdp.detailFormat"), v: format ?? "" },
    { k: t("pdp.detailSku"), v: sku ?? "" },
    {
      k: t("pdp.detailStock"),
      v: availability?.locations?.length ? `${stockTotal} ${t("sec.inStockN")}` : t("sec.untracked"),
    },
    { k: t("pdp.detailDelivery"), v: t("pdp.detailDeliveryValue") },
    { k: t("pdp.detailPayment"), v: "Tabby · Tamara · Card" },
  ].filter((r) => r.v)

  const filtered = stars ? reviews.filter((r) => Math.round(r.rating) === Number(stars)) : reviews
  const dist = summary.distribution ?? {}
  const related = siblings.filter((p) => p.id !== product.id && p.handle.includes((category ?? "").toLowerCase())).slice(0, 4)
  const relatedFallback = siblings.filter((p) => p.id !== product.id).slice(0, 4)
  const alsoLiked = (related.length >= 2 ? related : relatedFallback).slice(0, 4)

  const money0 = (n: number | null) => (n === null || n === undefined ? "—" : money(n, currency))
  const saved = new Set(wishlist)

  return (
    <>
      <div className="ds-wrap">
        <div className="ds-page-head">
          <Link className="ds-back-btn" href="/shop">
            <span aria-hidden="true">←</span> {t("pdp.back")}
          </Link>
          <span className="ds-badge ds-badge-green">
            <span className="ds-dot ds-g" aria-hidden="true" /> {t("hero.inStock")}
          </span>
        </div>
      </div>

      <div className="ds-wrap ds-pd-grid">
        <div className="ds-pd">
          <div className="ds-pd-art">
            {category && <span className="ds-badge ds-badge-gold">{category}</span>}
            <span className="ds-stage-glow" aria-hidden="true" />
            <ProductStage handle={product.handle} fallback={product.thumbnail} alt={product.title} priority />
            <WishButton
              handle={product.handle}
              saved={saved.has(product.handle)}
              saveLabel={t("card.save")}
              savedLabel={t("card.saved")}
              className="ds-wish"
            />
          </div>

          {images.length > 1 && (
            <div className="ds-pd-thumbs">
              {images.slice(0, 5).map((src, i) => (
                <div className={`ds-thumb${i === 0 ? " ds-active" : ""}`} key={src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`${product.title} ${i + 1}`} loading="lazy" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ds-pd">
          <h1>{product.title}</h1>

          <div className="ds-rating-row" style={{ gap: 12 }}>
            {summary.count > 0 ? (
              <>
                <Stars value={summary.average} count={summary.count} reviewsLabel={t("review.reviews")} />
                <a href="#reviews" className="ds-link-btn">
                  {t("review.basedOn")} {summary.count}
                </a>
              </>
            ) : (
              <span className="ds-muted">{t("review.none")}</span>
            )}
          </div>

          <p className="ds-desc">{description.replace(/<[^>]+>/g, " ").slice(0, 420)}</p>

          <div className="ds-pd-price-row">
            <span className="ds-price">{money0(price)}</span>
            {onSale && <span className="ds-price-old">{money0(original)}</span>}
            {onSale && (
              <span className="ds-badge ds-badge-amber" style={{ alignSelf: "center" }}>
                −{Math.round((1 - (price ?? 0) / (original ?? 1)) * 100)}%
              </span>
            )}
          </div>
          {typeof price === "number" && (
            <p className="ds-sub-note">
              <bdi>4 × {money(payIn4(price), currency)}</bdi> · Tabby · Tamara
            </p>
          )}

          <PdpBuy
            variants={variants}
            currency={currency}
            copy={{
              oneTime: t("pdp.buyOnce"),
              oneTimeSub: t("pdp.buyOnceSub"),
              save: t("pdp.buySave"),
              saveSub: t("pdp.buySaveSub"),
              add: t("card.add"),
              adding: t("card.adding"),
              added: t("card.added"),
              soldOut: t("misc.soldOut"),
              qty: t("qty.label"),
              price: t("pdp.offers"),
            }}
          />

          <div className="ds-bnpl">
            <div>
              <b>Tabby</b>4 × {money0(price ? payIn4(price) : null)}
            </div>
            <div>
              <b>Tamara</b>4 × {money0(price ? payIn4(price) : null)}
            </div>
            <div>
              <b>Click &amp; collect</b>
              {availability?.locations?.some((l) => l.pickup && l.available > 0) ? "Dubai Mall" : "—"}
            </div>
          </div>

          <div className="ds-spec-grid">
            <div className="ds-spec">
              <b>60 m²</b>
              <span>{t("pdp.spec1")}</span>
            </div>
            <div className="ds-spec">
              <b>30d</b>
              <span>{t("pdp.spec2")}</span>
            </div>
            <div className="ds-spec">
              <b>QR</b>
              <span>{t("pdp.spec3")}</span>
            </div>
            <div className="ds-spec">
              <b>2y</b>
              <span>{t("pdp.spec4")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------- DETAILS -------------------------------- */}
      <section className="ds-section ds-section-tight" id="details">
        <div className="ds-wrap">
          <div className="ds-pd-details" data-reveal-single="">
            <div>
              <h2>{t("pdp.detailsTitle")}</h2>
              <p className="ds-pd-details-desc">{description.replace(/<[^>]+>/g, " ")}</p>
            </div>
            <dl className="ds-pd-detail-list">
              {detailRows.map((r) => (
                <div key={r.k}>
                  <dt>{r.k}</dt>
                  <dd dir="auto">{r.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* -------------------------------- REVIEWS ------------------------------- */}
      <section className="ds-section" id="reviews">
        <div className="ds-wrap">
          <div className="ds-sec-head">
            <div>
              <h2>{t("sec.ratedBy")}</h2>
            </div>
          </div>

          <div className="ds-split">
            <div>
              <div className="ds-rating-summary">
                <div>
                  <div className="ds-big-score">{summary.count ? summary.average.toFixed(1) : "—"}</div>
                  <Stars value={summary.average || 0} showValue={false} />
                  <p className="ds-muted" style={{ marginBlockStart: 6 }}>
                    {t("review.basedOn")} {summary.count} {t("review.reviews")}
                  </p>
                </div>
                <div style={{ flex: 1, minWidth: 180 }}>
                  {[5, 4, 3, 2, 1].map((s) => {
                    const n = dist[s] ?? 0
                    const pct = summary.count ? Math.round((n / summary.count) * 100) : 0
                    return (
                      <a className="ds-bar-row" key={s} href={`?stars=${s}#reviews`} aria-label={`${s} stars`}>
                        <span>{s}★</span>
                        <span className="ds-bar">
                          <i style={{ width: `${pct}%` }} />
                        </span>
                        <span>{n}</span>
                      </a>
                    )
                  })}
                </div>
              </div>

              {reviews.length > 0 && (
                <div className="ds-review-filters" style={{ marginBlockStart: 18 }}>
                  <Link className={`ds-chip${!stars ? " ds-active" : ""}`} href="#reviews">
                    {t("sec.all")} ({reviews.length})
                  </Link>
                  {[5, 4, 3].map((s) => {
                    const n = dist[s] ?? 0
                    if (!n) return null
                    return (
                      <Link
                        className={`ds-chip${Number(stars) === s ? " ds-active" : ""}`}
                        href={`?stars=${s}#reviews`}
                        key={s}
                      >
                        {s}★ ({n})
                      </Link>
                    )
                  })}
                </div>
              )}

              <div className="ds-review-grid" style={{ gridTemplateColumns: "1fr", marginBlockStart: 8 }}>
                {filtered.map((r) => (
                  <article className="ds-review" key={r.id}>
                    <div className="ds-review-who" style={{ marginBlockStart: 0 }}>
                      <span className="ds-avatar" aria-hidden="true">
                        {r.customer_name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <b>{r.customer_name}</b>
                        {r.verified_purchase ? <span>{t("review.verified")}</span> : <span className="ds-muted">{new Date(r.created_at).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-AE")}</span>}
                      </div>
                      <span style={{ marginInlineStart: "auto" }}>
                        <Stars value={r.rating} showValue={false} />
                      </span>
                    </div>
                    {r.title && <b className="ds-review-title">{r.title}</b>}
                    <p>{r.body}</p>
                  </article>
                ))}
                {!reviews.length && (
                  <div className="ds-empty ds-empty-wide">
                    <div className="ds-big" aria-hidden="true">
                      ✧
                    </div>
                    <h4>{t("review.none")}</h4>
                    <p>{t("review.noneBody")}</p>
                  </div>
                )}
              </div>
            </div>

            {/* No review input here on purpose: a rating can only be written by someone the
                product was actually delivered to, so the form lives on the order page and only
                appears there once the order's fulfilment reads as delivered. */}
            <aside className="ds-rv-after">
              <b>{t("review.afterTitle")}</b>
              <p>{t("review.afterBody")}</p>
              <Link className="ds-btn ds-btn-ghost" href="/orders">
                {t("review.afterCta")}
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* -------------------------------- RELATED ------------------------------- */}
      {alsoLiked.length > 0 && (
        <section className="ds-section" style={{ paddingBlockStart: 0 }}>
          <div className="ds-wrap">
            <div className="ds-sec-head">
              <div>
                <h2>{t("sec.loved")}</h2>
              </div>
              <Link className="ds-link-btn" href="/shop">
                {t("sec.viewAll")} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="ds-grid ds-cols4 ds-grid-cards" data-reveal-group="">
              {alsoLiked.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  currency={currency}
                  rating={globalReviews.by_product?.[p.id]}
                  saved={saved.has(p.handle)}
                  t={t}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
