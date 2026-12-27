import { clientForRegion, medusa } from "./medusa"
import type { Product, Region } from "./types"

export type { Product, Region, Variant, Cart, CartItem, Order } from "./types"

/** All markets the backend exposes (6 GCC regions once Phase 1 has run). */
export async function getRegions(): Promise<Region[]> {
  const res = (await medusa.store.region.list()) as unknown as { regions: Region[] }
  return res.regions ?? []
}

/** Default market for the demo: AED (UAE) if present, otherwise the first region. */
export async function getDefaultRegion(): Promise<Region> {
  const regions = await getRegions()
  if (!regions.length) throw new Error("No regions configured on the backend")
  return regions.find((r) => r.currency_code === "aed") ?? regions[0]
}

export async function getRegion(idOrCurrency?: string): Promise<Region> {
  const regions = await getRegions()
  if (!idOrCurrency) return regions.find((r) => r.currency_code === "aed") ?? regions[0]
  const wanted = idOrCurrency.toLowerCase()
  return (
    regions.find((r) => r.id === idOrCurrency) ??
    regions.find((r) => r.currency_code === wanted) ??
    regions[0]
  )
}

/** Products visible to this storefront's publishable key (App channel), priced for the region. */
export async function listProducts(regionId: string, limit = 24): Promise<Product[]> {
  // the market's key owns the channel that decides which products this country can buy
  const client = await clientForRegion(await getRegion(regionId))
  const res = (await client.store.product.list({
    region_id: regionId,
    limit,
    fields: "*variants.calculated_price",
  })) as unknown as { products: Product[] }
  return res.products ?? []
}

export async function getProductByHandle(handle: string, regionId: string): Promise<Product | null> {
  const client = await clientForRegion(await getRegion(regionId))
  const res = (await client.store.product.list({
    handle,
    region_id: regionId,
    limit: 1,
    fields: "*variants.calculated_price,*images",
  })) as unknown as { products: Product[] }
  return res.products?.[0] ?? null
}

/** Money formatting. Medusa stores `amount` in the currency's MAJOR unit, so it is formatted as-is. */
export function money(amount: number | null | undefined, currencyCode = "aed") {
  if (amount === null || amount === undefined) return "—"
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: currencyCode.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(amount)
}

export function lowestPrice(product: Product): number | null {
  const amounts = (product.variants ?? [])
    .map((v) => v.calculated_price?.calculated_amount)
    .filter((n): n is number => typeof n === "number")
  return amounts.length ? Math.min(...amounts) : null
}
