import Link from "next/link"

// Next 16 (cacheComponents): this route reads live commerce data and must not be prerendered.
export const instant = false
import { notFound } from "next/navigation"
import { getDefaultRegion, getProductByHandle, money } from "@/lib/data"
import { addToCart } from "@/lib/cart"

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const region = await getDefaultRegion()
  const product = await getProductByHandle(handle, region.id)
  if (!product) notFound()

  const variant = product.variants?.[0]
  const price = variant?.calculated_price?.calculated_amount ?? null

  return (
    <div className="py-14">
      <Link href="/shop" className="eyebrow hover:text-[var(--color-gold)]">
        ← Back to collection
      </Link>

      <div className="mt-8 grid gap-12 md:grid-cols-2">
        <div className="h-[420px] border border-[var(--color-line)] bg-[var(--color-surface)]" />

        <div>
          <h1 className="display text-4xl">{product.title}</h1>
          {product.subtitle ? (
            <p className="mt-3 text-sm text-[var(--color-muted)]">{product.subtitle}</p>
          ) : null}

          <p className="mt-7 text-2xl text-[var(--color-gold)]">
            {money(price, variant?.calculated_price?.currency_code ?? region.currency_code)}
          </p>

          {product.description ? (
            <p className="mt-7 text-sm leading-relaxed text-[var(--color-muted)]">{product.description}</p>
          ) : null}

          <div className="mt-9 border-t border-[var(--color-line)] pt-7">
            {variant ? (
              <form
                action={async () => {
                  "use server"
                  await addToCart(variant.id, 1)
                }}
              >
                <button
                  type="submit"
                  className="w-full border border-[var(--color-gold)] px-6 py-3.5 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] transition hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)]"
                >
                  Add to cart
                </button>
              </form>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No purchasable variant.</p>
            )}

            <dl className="mt-7 space-y-2 text-xs text-[var(--color-muted)]">
              <div className="flex justify-between border-b border-[var(--color-line-soft)] pb-2">
                <dt>SKU</dt>
                <dd>{variant?.sku ?? "—"}</dd>
              </div>
              <div className="flex justify-between border-b border-[var(--color-line-soft)] pb-2">
                <dt>Market</dt>
                <dd>{region.name} · {region.currency_code.toUpperCase()}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Availability</dt>
                <dd>Checked at checkout against the App channel's locations</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
