import { clientForRegion, storeClient } from "./medusa"
import { getRegion } from "./data"
import { getActiveRegion } from "./region"
import type { Cart, Product, Region } from "./types"

/**
 * The market's own publishable key. Assortment is per sales channel in Medusa, and each market key
 * is bound to its own channel — reading the catalogue with the shared key showed every country the
 * same 66 products, whatever the selector said.
 */
async function marketClient(regionId: string) {
  const region = await getRegion(regionId)
  return clientForRegion(region)
}

/** Product categories (real records, created by scripts/setup-categories.mjs). */
export type Category = { id: string; name: string; handle: string; description?: string | null }

export async function getCategories(): Promise<Category[]> {
  const client = await storeClient()
  const res = await client.store.category.list({ limit: 50, order: "name" })
  return (res.product_categories ?? []) as unknown as Category[]
}

export async function getCategoryByHandle(handle: string): Promise<Category | null> {
  const client = await storeClient()
  const res = await client.store.category.list({ handle, limit: 1 })
  return ((res.product_categories ?? [])[0] as unknown as Category) ?? null
}

/** All published products, optionally narrowed to a category. */
export async function listProducts(
  regionId: string,
  opts: { categoryId?: string; limit?: number } = {}
): Promise<Product[]> {
  const client = await marketClient(regionId)
  const res = await client.store.product.list({
    region_id: regionId,
    limit: opts.limit ?? 100,
    fields: "*variants.calculated_price,*images",
    ...(opts.categoryId ? { category_id: [opts.categoryId] } : {}),
  })
  return (res.products ?? []) as unknown as Product[]
}

/** Exact products by handle — one request, used by the shop-the-room devices. */
export async function listProductsByHandle(regionId: string, handles: string[]): Promise<Product[]> {
  if (handles.length === 0) return []
  const client = await marketClient(regionId)
  const res = await client.store.product.list({
    region_id: regionId,
    handle: handles,
    limit: handles.length,
    fields: "*variants.calculated_price,*images,*categories",
  })
  return (res.products ?? []) as unknown as Product[]
}

/**
 * Catalogue titles in the visitor's language for a set of handles. Order lines and cart lines hold a
 * title *snapshot* taken when they were written, so in Arabic the snapshot is English and has to be
 * overlaid for display — the record itself is never rewritten.
 */
export async function titlesForHandles(handles: string[]): Promise<Record<string, string>> {
  if (!handles.length) return {}
  const region = await getActiveRegion()
  const products = await listProductsByHandle(region.id, handles)
  const byHandle = new Map(products.map((p) => [p.handle, p.title]))
  return Object.fromEntries(handles.map((h) => [h, byHandle.get(h) ?? ""]))
}

/** A category's products plus that category's true total — one request, used by the home rails. */
export async function listCategoryRail(
  regionId: string,
  categoryId: string,
  limit = 8
): Promise<{ products: Product[]; count: number }> {
  const client = await marketClient(regionId)
  const res = (await client.store.product.list({
    region_id: regionId,
    limit,
    fields: "*variants.calculated_price,*images",
    category_id: [categoryId],
  })) as unknown as { products?: Product[]; count?: number }
  return { products: res.products ?? [], count: res.count ?? 0 }
}

/** How many published products sit in a category — one cheap call, no product payload. */
export async function countProducts(regionId: string, categoryId?: string): Promise<number> {
  const client = await marketClient(regionId)
  const res = (await client.store.product.list({
    region_id: regionId,
    limit: 1,
    ...(categoryId ? { category_id: [categoryId] } : {}),
  })) as unknown as { count?: number }
  return res.count ?? 0
}

export type ReviewRow = {
  id: string
  product_id: string
  customer_name: string
  rating: number
  title: string | null
  body: string | null
  verified_purchase: boolean
  created_at: string
}

export type ReviewSummary = { count: number; average: number; distribution?: Record<number, number> }

export type AvailabilityLocation = {
  id: string
  name: string
  city: string | null
  country: string | null
  stocked: number
  reserved: number
  available: number
  pickup: boolean
}

export type Availability = {
  variant_id: string
  tracked: boolean
  total_available?: number
  locations: AvailabilityLocation[]
}

const BACKEND = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"
const KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

/** Server-side call to our own store routes (reviews + availability are custom modules). */
async function storeGet<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${BACKEND}${path}`, {
      headers: { "x-publishable-api-key": KEY },
      cache: "no-store",
    })
    if (!r.ok) return null
    return (await r.json()) as T
  } catch {
    return null
  }
}

export async function getProductReviews(productId: string) {
  const data = await storeGet<{ reviews: ReviewRow[]; summary: ReviewSummary }>(
    `/store/products/${productId}/reviews`
  )
  return data ?? { reviews: [], summary: { count: 0, average: 0 } }
}

export async function getGlobalReviews() {
  const data = await storeGet<{
    summary: ReviewSummary
    latest: ReviewRow[]
    by_product: Record<string, { count: number; average: number }>
  }>("/store/reviews")
  return data ?? { summary: { count: 0, average: 0 }, latest: [], by_product: {} }
}

export async function getAvailability(variantId: string): Promise<Availability> {
  const data = await storeGet<Availability>(`/store/variants/${variantId}/availability`)
  return data ?? { variant_id: variantId, tracked: false, locations: [] }
}

/**
 * Write a review. The backend refuses unless `order_id` names a delivered order that contains the
 * product, so `order_id` is not optional — it is the proof.
 */
export async function postReview(
  productId: string,
  body: {
    order_id: string
    customer_name?: string
    customer_email?: string
    rating: number
    title?: string
    body?: string
  }
): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch(`${BACKEND}/store/products/${productId}/reviews`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-publishable-api-key": KEY },
    body: JSON.stringify(body),
  })
  if (r.ok) return { ok: true }
  const e = await r.json().catch(() => ({}))
  return { ok: false, error: (e as { message?: string }).message ?? `HTTP ${r.status}` }
}

/* ---------- money + ratings (shared) ---------- */
export function money(amount: number | null | undefined, currency: string, locale = "en-AE"): string {
  if (amount === null || amount === undefined) return "—"
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

export function lowestPrice(p: Product): number | null {
  const amounts = (p.variants ?? [])
    .map((v) => v.calculated_price?.calculated_amount)
    .filter((n): n is number => typeof n === "number")
  return amounts.length ? Math.min(...amounts) : null
}

/** Tabby/Tamara-style split of a real price into 4 interest-free payments. */
export function payIn4(amount: number): number {
  return Math.round((amount / 4) * 100) / 100
}

export type { Product, Region, Cart }
