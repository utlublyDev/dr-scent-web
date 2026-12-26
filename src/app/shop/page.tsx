import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import { getCategories, getCategoryByHandle, listProducts, getGlobalReviews } from "@/lib/catalog"
import { ProductCard } from "@/components/ProductCard"

export const instant = false

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; sort?: string }>
}) {
  const { cat, sort } = await searchParams
  const region = await getActiveRegion()
  const currency = region.currency_code ?? "aed"

  const [categories, active, reviews] = await Promise.all([
    getCategories(),
    cat ? getCategoryByHandle(cat) : Promise.resolve(null),
    getGlobalReviews(),
  ])

  let products = await listProducts(region.id, { limit: 100, categoryId: active?.id })

  if (sort === "low" || sort === "high") {
    const amount = (p: (typeof products)[number]) =>
      p.variants?.[0]?.calculated_price?.calculated_amount ?? 0
    products = [...products].sort((a, b) => (sort === "low" ? amount(a) - amount(b) : amount(b) - amount(a)))
  }

  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <p className="ds-eyebrow">{active ? active.name : "The collection"}</p>
            <h2>{active ? active.name : "All fragrances"}</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 6 }}>
              {products.length} product{products.length === 1 ? "" : "s"} · priced in {currency.toUpperCase()}
            </p>
          </div>
          <Link className="ds-link-btn" href="/cart">
            View cart →
          </Link>
        </div>

        <div className="ds-chips" style={{ marginBottom: 18 }}>
          <Link className={`ds-chip${!active ? " ds-active" : ""}`} href="/shop">
            All
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              className={`ds-chip${active?.id === c.id ? " ds-active" : ""}`}
              href={`/shop?cat=${c.handle}`}
            >
              {c.name}
            </Link>
          ))}
        </div>

        <div className="ds-chips" style={{ marginBottom: 26, gap: 8 }}>
          <Link className={`ds-chip${!sort ? " ds-active" : ""}`} href={active ? `/shop?cat=${active.handle}` : "/shop"}>
            Featured
          </Link>
          <Link
            className={`ds-chip${sort === "low" ? " ds-active" : ""}`}
            href={`/shop?${active ? `cat=${active.handle}&` : ""}sort=low`}
          >
            Price ↑
          </Link>
          <Link
            className={`ds-chip${sort === "high" ? " ds-active" : ""}`}
            href={`/shop?${active ? `cat=${active.handle}&` : ""}sort=high`}
          >
            Price ↓
          </Link>
        </div>

        {products.length ? (
          <div className="ds-grid ds-cols4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} currency={currency} rating={reviews.by_product?.[p.id]} />
            ))}
          </div>
        ) : (
          <div className="ds-panel">
            <p>Nothing in this collection yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
