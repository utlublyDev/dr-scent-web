import Link from "next/link"
import { listProducts, lowestPrice, money } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { ProductMedia } from "@/components/ProductMedia"

export const instant = false

export default async function ShopPage() {
  const region = await getActiveRegion()
  const products = await listProducts(region.id, 48)

  return (
    <div className="py-14">
      <div className="flex items-baseline justify-between border-b border-[var(--color-line)] pb-6">
        <h1 className="display text-3xl">The collection</h1>
        <span className="eyebrow">
          {region.name} · {region.currency_code.toUpperCase()}
        </span>
      </div>

      {products.length === 0 ? (
        <p className="py-16 text-sm text-[var(--color-muted)]">Nothing published to this channel yet.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <li key={p.id} className="rounded-[20px] border border-[var(--color-line)] bg-[var(--color-surface)]">
              <Link href={`/product/${p.handle}`} className="group flex h-full flex-col p-7">
                <ProductMedia
                  src={p.thumbnail ?? p.images?.[0]?.url}
                  alt={p.title}
                  className="h-56 w-full"
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                />
                <h2 className="mt-5 text-base font-medium group-hover:text-[var(--color-gold-soft)]">
                  {p.title}
                </h2>
                {p.subtitle ? (
                  <p className="mt-1 text-xs text-[var(--color-muted)]">{p.subtitle}</p>
                ) : null}
                <p className="mt-auto pt-4 text-sm text-[var(--color-gold)]">
                  {money(lowestPrice(p), region.currency_code)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
