import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import { countProducts, getCategories, getCategoryByHandle, listProducts, getGlobalReviews } from "@/lib/catalog"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"
import { ProductCard } from "@/components/ProductCard"

export const instant = false

const CATEGORY_AR: Record<string, string> = {
  "aroma-oil": "زيوت عطرية",
  diffuser: "أجهزة تعطير",
  "fabric-spray": "معطرات أقمشة",
  "humidifier-oil": "زيوت مرطبات",
  aerosol: "معطرات جوية",
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; sort?: string }>
}) {
  const { cat, sort } = await searchParams
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const currency = region.currency_code ?? "aed"
  const saved = new Set(wishlist)

  const [categories, active, reviews] = await Promise.all([
    getCategories(),
    cat ? getCategoryByHandle(cat) : Promise.resolve(null),
    getGlobalReviews(),
  ])

  let products = await listProducts(region.id, { limit: 100, categoryId: active?.id })

  /* Only offer the categories this market actually carries: a Kuwaiti shopper should not see an
     "Aerosol Air Freshener" filter that opens onto an empty grid. */
  const categoryCounts = await Promise.all(categories.map((c) => countProducts(region.id, c.id)))
  const visibleCategories = categories.filter((_, i) => categoryCounts[i] > 0)

  if (sort === "low" || sort === "high") {
    const amount = (p: (typeof products)[number]) =>
      p.variants?.[0]?.calculated_price?.calculated_amount ?? 0
    products = [...products].sort((a, b) => (sort === "low" ? amount(a) - amount(b) : amount(b) - amount(a)))
  }

  const name = (c: { name: string; handle: string }) => (locale === "ar" ? (CATEGORY_AR[c.handle] ?? c.name) : c.name)
  const keep = (nextSort?: string) => {
    const q = new URLSearchParams()
    if (active) q.set("cat", active.handle)
    if (nextSort) q.set("sort", nextSort)
    const s = q.toString()
    return s ? `/shop?${s}` : "/shop"
  }

  return (
    <div className="ds-section" style={{ paddingBlockStart: 34 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <h2>{active ? name(active) : t("sec.categories")}</h2>
            <p>
              {products.length} {t("sec.productsN")} · {currency.toUpperCase()}
            </p>
          </div>
          <Link className="ds-link-btn" href="/cart">
            {locale === "ar" ? "عرض السلة" : "View cart"} <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="ds-chips ds-chips-scroll" style={{ marginBlockEnd: 10 }}>
          <Link className={`ds-chip${!active ? " ds-active" : ""}`} href="/shop">
            {t("sec.all")}
          </Link>
          {visibleCategories.map((c) => (
            <Link
              key={c.id}
              className={`ds-chip${active?.id === c.id ? " ds-active" : ""}`}
              href={`/shop?cat=${c.handle}`}
            >
              {name(c)}
            </Link>
          ))}
        </div>

        <div className="ds-chips" style={{ marginBlockEnd: 24 }}>
          <Link className={`ds-chip${!sort ? " ds-active" : ""}`} href={keep()}>
            {locale === "ar" ? "مميز" : "Featured"}
          </Link>
          <Link className={`ds-chip${sort === "low" ? " ds-active" : ""}`} href={keep("low")}>
            {locale === "ar" ? "السعر ↑" : "Price ↑"}
          </Link>
          <Link className={`ds-chip${sort === "high" ? " ds-active" : ""}`} href={keep("high")}>
            {locale === "ar" ? "السعر ↓" : "Price ↓"}
          </Link>
        </div>

        {products.length ? (
          <div className="ds-grid ds-cols4 ds-grid-cards" data-reveal-group="">
            {products.map((p, i) => (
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
        ) : (
          <div className="ds-empty ds-empty-wide">
            <div className="ds-big" aria-hidden="true">
              ✧
            </div>
            <h4>{locale === "ar" ? "لا يوجد شيء في هذه المجموعة بعد" : "Nothing in this collection yet"}</h4>
            <Link className="ds-btn ds-btn-ghost" href="/shop">
              {t("sec.all")}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
