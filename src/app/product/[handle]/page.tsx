import Link from "next/link"
import { notFound } from "next/navigation"
import { getProductByHandle } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { ProductMedia } from "@/components/ProductMedia"
import { VariantPicker } from "@/components/VariantPicker"

export const instant = false

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const region = await getActiveRegion()
  const product = await getProductByHandle(handle, region.id)
  if (!product) notFound()

  const currency = region.currency_code
  const variants = (product.variants ?? []).map((v) => ({
    id: v.id,
    title: v.title ?? v.sku ?? "Default",
    amount: v.calculated_price?.calculated_amount ?? null,
    sku: v.sku ?? null,
    // The Store API does not expose inventory_quantity (2.25.x), so stock is enforced server-side
    // when the line item is created; only an explicit allow_backorder=false + zero stock can be
    // ruled out here.
    inStock: !(v.manage_inventory && v.inventory_quantity === 0 && !v.allow_backorder),
  }))

  return (
    <div className="py-14">
      <Link href="/shop" className="eyebrow hover:text-[var(--color-gold)]">
        ← Back to collection
      </Link>

      <div className="mt-8 grid gap-12 md:grid-cols-2">
        <ProductMedia
          src={product.images?.[0]?.url ?? product.thumbnail}
          alt={product.title}
          className="h-[420px] w-full"
          sizes="(min-width: 768px) 45vw, 90vw"
          priority
        />

        <div>
          <h1 className="display text-4xl">{product.title}</h1>
          {product.subtitle ? (
            <p className="mt-3 text-sm text-[var(--color-muted)]">{product.subtitle}</p>
          ) : null}

          {product.description ? (
            <p className="mt-6 text-sm leading-relaxed text-[var(--color-muted)]">
              {product.description}
            </p>
          ) : null}

          <div className="mt-9 border-t border-[var(--color-line)] pt-7">
            <VariantPicker variants={variants} currency={currency} />

            <dl className="mt-7 space-y-2 text-xs text-[var(--color-muted)]">
              <div className="flex justify-between border-b border-[var(--color-line-soft)] pb-2">
                <dt>Market</dt>
                <dd>
                  {region.name} · {currency.toUpperCase()}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[var(--color-line-soft)] pb-2">
                <dt>Variants</dt>
                <dd>{variants.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Availability</dt>
                <dd>Checked at add-to-cart against the App channel&apos;s locations</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
