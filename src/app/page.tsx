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
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"
import { ProductCard, Stars } from "@/components/ProductCard"
import { ProductStage } from "@/components/ProductStage"
import { Quiz } from "@/components/Quiz"

export const instant = false

const CATEGORY_AR: Record<string, string> = {
  "aroma-oil": "زيوت عطرية",
  diffuser: "أجهزة تعطير",
  "fabric-spray": "معطرات أقمشة",
  "humidifier-oil": "زيوت مرطبات",
  aerosol: "معطرات جوية",
}

export default async function Home() {
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const currency = region.currency_code ?? "aed"

  const [products, categories, reviews] = await Promise.all([
    listProducts(region.id, { limit: 16 }),
    getCategories(),
    getGlobalReviews(),
  ])

  const featured = products[0]
  const featuredVariant = featured?.variants?.[0]
  const availability = featuredVariant ? await getAvailability(featuredVariant.id) : null
  const featuredPrice = featured ? lowestPrice(featured) : null
  const grid = products.slice(0, 4)
  const saved = new Set(wishlist)

  const catName = (c: { name: string; handle: string }) =>
    locale === "ar" ? (CATEGORY_AR[c.handle] ?? c.name) : c.name

  return (
    <>
      {/* ---------------------------------- HERO ---------------------------------- */}
      <section className="ds-hero">
        <div className="ds-wrap ds-hero-grid">
          <div className="ds-hero-copy">
            <p className="ds-eyebrow" data-hero="">
              {t("hero.eyebrow")}
            </p>
            <h1 data-hero="">
              <span>{t("hero.title1")}</span>
              <br />
              <em>{t("hero.title2")}</em>
            </h1>
            <p className="ds-sub" data-hero="">
              {t("hero.sub")}
            </p>
            <div className="ds-hero-ctas" data-hero="">
              <Link className="ds-btn ds-btn-gold" href="/shop">
                {t("hero.cta1")}
              </Link>
              <Link className="ds-btn ds-btn-ghost" href="/device">
                <span className="ds-play" aria-hidden="true">
                  ▶
                </span>
                {t("hero.cta2")}
              </Link>
            </div>
            <div className="ds-hero-proof" data-hero="">
              <div className="ds-proof">
                <b>{reviews.summary.average ? `${reviews.summary.average} ★` : "— ★"}</b>
                <span>
                  {reviews.summary.count
                    ? `${reviews.summary.count} ${t("hero.proofReviews")}`
                    : t("hero.proofFirst")}
                </span>
              </div>
              <div className="ds-proof">
                <b>{t("hero.proofTime")}</b>
                <span>{t("hero.proofPairing")}</span>
              </div>
              <div className="ds-proof">
                <b>6</b>
                <span>{t("hero.proofMarkets")}</span>
              </div>
            </div>
          </div>

          <div className="ds-hero-visual">
            <div className="ds-hero-ring" aria-hidden="true" />
            <div className="ds-hero-ring ds-hero-ring-2" aria-hidden="true" />

            {availability?.locations?.[0] && (
              <div className="ds-float-chip ds-fc1">
                <span className="ds-dot ds-g" aria-hidden="true" />
                <span>
                  {availability.locations[0].name} · {t("hero.inStock")}
                </span>
                <small>
                  {availability.locations[0].available} {t("hero.available")}
                  {availability.locations[0].pickup ? ` · ${t("hero.collect")}` : ""}
                </small>
              </div>
            )}

            <div className="ds-hero-card">
              <div className="ds-art">
                <span className="ds-stage-glow" aria-hidden="true" />
                {featured && (
                  <ProductStage
                    handle={featured.handle}
                    fallback={featured.thumbnail}
                    alt={featured.title}
                    priority
                  />
                )}
              </div>
              <h3>{featured?.title ?? "Dr. Scent"}</h3>
              <Stars
                value={reviews.summary.average || 0}
                count={reviews.summary.count}
                showValue={Boolean(reviews.summary.count)}
                reviewsLabel={t("review.reviews")}
              />
              <p className="ds-price ds-hero-price">{money(featuredPrice, currency)}</p>
              {typeof featuredPrice === "number" && (
                <p className="ds-sub-note">
                <bdi>4 × {money(payIn4(featuredPrice), currency)}</bdi> · Tabby
              </p>
              )}
              {featured && (
                <Link className="ds-btn ds-btn-gold ds-btn-block" href={`/product/${featured.handle}`}>
                  {t("hero.view")}
                </Link>
              )}
            </div>

            <div className="ds-float-chip ds-fc2">
              <span aria-hidden="true">◇</span>
              <span>{t("hero.freeDelivery")}</span>
              <small>{t("hero.freeDeliverySub")}</small>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ BESTSELLERS ------------------------------ */}
      <section className="ds-section">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <p className="ds-eyebrow">{t("sec.catalogue")}</p>
              <h2>{t("sec.loved")}</h2>
            </div>
            <Link className="ds-link-btn" href="/shop">
              {t("sec.viewAll")} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="ds-chips ds-chips-scroll" data-reveal-single="">
            <Link className="ds-chip ds-active" href="/shop">
              {t("sec.all")}
            </Link>
            {categories.map((c) => (
              <Link key={c.id} className="ds-chip" href={`/shop?cat=${c.handle}`}>
                {catName(c)}
              </Link>
            ))}
          </div>

          <div className="ds-grid ds-cols4 ds-grid-cards" data-reveal-group="">
            {grid.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={currency}
                rating={reviews.by_product[p.id]}
                saved={saved.has(p.handle)}
                t={t}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------- SCENT FINDER ---------------------------- */}
      <section className="ds-section ds-section-tight">
        <div className="ds-wrap">
          <Quiz
            categories={categories.map((c) => ({ handle: c.handle, name: catName(c) }))}
            products={products.slice(0, 10).map((p) => ({
              id: p.id,
              handle: p.handle,
              title: p.title,
              variantId: p.variants?.[0]?.id,
              price: money(lowestPrice(p), currency),
            }))}
            copy={{
              eyebrow: t("sec.findEyebrow"),
              title: t("sec.find"),
              sub: t("sec.findSub"),
              match: t("sec.yourMatch"),
              shop: t("sec.viewAll"),
              q1: locale === "ar" ? "١ · أين ستعطّر؟" : "1 · Where will it scent?",
              q2: locale === "ar" ? "٢ · مزاجك؟" : "2 · Your mood?",
              q3: locale === "ar" ? "٣ · الشدة؟" : "3 · Intensity?",
              space: [
                { val: "home", label: locale === "ar" ? "🏠 المنزل" : "🏠 Home" },
                { val: "office", label: locale === "ar" ? "🏢 المكتب" : "🏢 Office" },
                { val: "gym", label: locale === "ar" ? "🏋️ النادي" : "🏋️ Gym" },
                { val: "hotel", label: locale === "ar" ? "🏨 فندق / مجلس" : "🏨 Hotel / Majlis" },
              ],
              mood: [
                { val: "warm", label: locale === "ar" ? "دافئ وخشبي" : "Warm & woody" },
                { val: "fresh", label: locale === "ar" ? "منعش ونظيف" : "Fresh & clean" },
                { val: "floral", label: locale === "ar" ? "زهري ناعم" : "Soft floral" },
              ],
              intensity: [
                { val: "light", label: locale === "ar" ? "خفيف" : "Light" },
                { val: "medium", label: locale === "ar" ? "متوسط" : "Medium" },
                { val: "strong", label: locale === "ar" ? "قوي" : "Strong" },
              ],
              notes: {
                light:
                  locale === "ar"
                    ? "انتشار لطيف للغرف الصغيرة وغرف النوم."
                    : "A gentle trail for small rooms and bedrooms.",
                medium:
                  locale === "ar"
                    ? "انتشار متوازن لمساحات المعيشة اليومية."
                    : "Balanced diffusion for everyday living spaces.",
                strong:
                  locale === "ar"
                    ? "زيوت مركّزة للغرف الكبيرة والمساحات التجارية."
                    : "Concentrated oils for larger rooms and commercial spaces.",
              },
              bullets: [
                locale === "ar"
                  ? "بمقاس مساحتك — بلا رائحة طاغية أبداً."
                  : "Sized to your space — no overpowering scent, ever.",
                locale === "ar"
                  ? "اشترك ووفّر ١٥٪ على العبوات، وألغِ في أي وقت."
                  : "Subscribe & Save 15% on refills, cancel anytime.",
              ],
              add: t("card.add"),
              adding: t("card.adding"),
              added: t("card.added"),
            }}
          />
        </div>
      </section>

      {/* -------------------------- SUBSCRIBE + COLLECT ------------------------- */}
      <section className="ds-section ds-section-tight">
        <div className="ds-wrap ds-split">
          <div className="ds-panel ds-band" data-reveal-single="">
            <p className="ds-eyebrow">{t("sec.subEyebrow")}</p>
            <h2>{t("sec.sub")}</h2>
            <p className="ds-band-copy">{t("sec.subBody")}</p>
            <ul className="ds-feature-list">
              <li>
                <span className="ds-tick">✓</span>
                <span>{t("sec.subBullet1")}</span>
              </li>
              <li>
                <span className="ds-tick">✓</span>
                <span>{t("sec.subBullet2")}</span>
              </li>
              <li>
                <span className="ds-tick">✓</span>
                <span>{t("sec.subBullet3")}</span>
              </li>
            </ul>
            <Link className="ds-btn ds-btn-gold ds-band-cta" href="/subscribe">
              {t("sec.subCta")}
            </Link>
          </div>

          <div className="ds-panel ds-band" data-reveal-single="">
            <p className="ds-eyebrow">{t("sec.collectEyebrow")}</p>
            <h2>{t("sec.collect")}</h2>
            <p className="ds-band-copy">
              {featured?.title ?? ""} — {t("sec.collectBody")}
            </p>
            <div className="ds-stock-list">
              {(availability?.locations ?? []).map((l) => (
                <div className="ds-stock-row" key={l.id}>
                  <span className="ds-pin" aria-hidden="true">
                    📍
                  </span>
                  <div>
                    <b>{l.name}</b>
                    <small>{l.pickup ? t("sec.collectInStore") : t("sec.shipsFrom")}</small>
                  </div>
                  <span className="ds-end">
                    <span className={`ds-dot ${l.available > 0 ? "ds-g" : "ds-r"}`} aria-hidden="true" />
                    {l.available > 0 ? `${l.available} ${t("sec.inStockN")}` : t("sec.outOfStock")}
                  </span>
                </div>
              ))}
              {!availability?.locations?.length && <p className="ds-muted">{t("sec.untracked")}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------- REVIEWS ------------------------------- */}
      <section className="ds-section ds-section-tight">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <p className="ds-eyebrow">{t("sec.reviewsEyebrow")}</p>
              <h2>{t("sec.ratedBy")}</h2>
            </div>
            {reviews.summary.count > 0 && (
              <div className="ds-rating-summary ds-rating-summary-inline">
                <span className="ds-big-score">{reviews.summary.average.toFixed(1)}</span>
                <div>
                  <Stars value={reviews.summary.average} showValue={false} />
                  <span className="ds-muted">
                    {t("review.basedOn")} {reviews.summary.count} {t("review.reviews")}
                  </span>
                </div>
              </div>
            )}
          </div>

          {reviews.latest.length ? (
            <div className="ds-review-grid" data-reveal-group="">
              {reviews.latest.slice(0, 3).map((r) => (
                <article className="ds-review" key={r.id} data-reveal="">
                  <Stars value={r.rating} showValue={false} />
                  <b className="ds-review-title">{r.title ?? ""}</b>
                  <p>{r.body}</p>
                  <div className="ds-review-who">
                    <span className="ds-avatar" aria-hidden="true">
                      {r.customer_name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <b>{r.customer_name}</b>
                      {r.verified_purchase && <span>{t("review.verified")}</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="ds-empty ds-empty-wide" data-reveal-single="">
              <div className="ds-big" aria-hidden="true">
                ✧
              </div>
              <h4>{t("review.none")}</h4>
              <p>{t("review.beFirst")}</p>
              <Link className="ds-btn ds-btn-ghost" href="/shop">
                {t("sec.viewAll")}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------ CATEGORIES ------------------------------ */}
      <section className="ds-section ds-section-tight ds-section-last">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <p className="ds-eyebrow">{t("sec.categoryEyebrow")}</p>
              <h2>{t("sec.categories")}</h2>
            </div>
          </div>
          <div className="ds-cat-grid" data-reveal-group="">
            {categories.slice(0, 5).map((c) => {
              const first = products.find((p) => p.handle.includes(c.handle.split("-")[0]))
              const n = products.filter((p) => p.handle.includes(c.handle.split("-")[0])).length
              return (
                <Link className="ds-cat" href={`/shop?cat=${c.handle}`} key={c.id} data-reveal="">
                  <span className="ds-cat-art">
                    <span className="ds-stage-glow" aria-hidden="true" />
                    {first && <ProductStage handle={first.handle} fallback={first.thumbnail} alt={catName(c)} />}
                  </span>
                  <span className="ds-cat-body">
                    <b>{catName(c)}</b>
                    <small>
                      {n} {t("sec.productsN")}
                    </small>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}
