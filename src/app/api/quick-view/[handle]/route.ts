import { NextResponse } from "next/server"
import { getProductByHandle, money } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { getAvailability, getProductReviews, lowestPrice, payIn4 } from "@/lib/catalog"

/**
 * Quick view payload. Deliberately server-side: the card list only carries price and images, so
 * description, options, availability and the review summary are read here, per product, straight
 * from the catalogue — the modal never invents a field.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const region = await getActiveRegion()
  const currency = region.currency_code ?? "aed"

  const product = await getProductByHandle(handle, region.id)
  if (!product) return NextResponse.json({ error: "not_found" }, { status: 404 })

  const firstVariant = product.variants?.[0]
  const [{ summary }, availability] = await Promise.all([
    getProductReviews(product.id),
    firstVariant ? getAvailability(firstVariant.id) : Promise.resolve(null),
  ])

  const price = lowestPrice(product)
  const original = firstVariant?.calculated_price?.original_amount ?? null
  const meta = (product as unknown as { metadata?: { category?: string; notes?: string } }).metadata

  return NextResponse.json({
    handle: product.handle,
    title: product.title,
    description: product.description ?? null,
    category: meta?.category ?? null,
    image: (product.images ?? [])[0]?.url ?? product.thumbnail ?? null,
    price,
    priceLabel: money(price, currency),
    original,
    originalLabel: typeof original === "number" ? money(original, currency) : null,
    tabbyLabel:
      typeof price === "number" ? `4 × ${money(payIn4(price), currency)}` : null,
    variants: (product.variants ?? []).map((v) => ({
      id: v.id,
      title: v.title ?? "Standard",
      sku: v.sku ?? null,
      amount: v.calculated_price?.calculated_amount ?? null,
    })),
    options: (product.options ?? []).map((o) => ({ title: o.title, value: o.values?.[0]?.value ?? "" })),
    sku: firstVariant?.sku ?? null,
    rating: { count: summary.count, average: summary.average },
    stock: {
      locations: (availability?.locations ?? []).map((l) => ({
        name: l.name,
        available: l.available,
        pickup: l.pickup,
      })),
      total: availability?.locations?.reduce((s, l) => s + l.available, 0) ?? 0,
    },
  })
}
