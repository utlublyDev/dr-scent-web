"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { WISHLIST_COOKIE } from "./cookies"
import { clientForRegion } from "./medusa"
import { getActiveRegion } from "./region"
import type { Product } from "./types"

/**
 * Wishlist.
 *
 * Stored in an httpOnly cookie of product handles: it survives a browser restart, it is readable
 * by the server (so /wishlist renders real catalogue products, prices and stock), and it needs no
 * account. The heart on a card is optimistic on the client and the cookie is the source of truth.
 */
const MAX = 40

export async function getWishlist(): Promise<string[]> {
  const jar = await cookies()
  const raw = jar.get(WISHLIST_COOKIE)?.value
  if (!raw) return []
  try {
    const parsed = JSON.parse(decodeURIComponent(raw))
    return Array.isArray(parsed) ? parsed.filter((h): h is string => typeof h === "string") : []
  } catch {
    return []
  }
}

export async function toggleWishlist(handle: string): Promise<{ saved: boolean; count: number }> {
  if (!handle) return { saved: false, count: (await getWishlist()).length }
  const jar = await cookies()
  const current = await getWishlist()
  const saved = current.includes(handle)
  const next = saved ? current.filter((h) => h !== handle) : [handle, ...current].slice(0, MAX)
  jar.set(WISHLIST_COOKIE, encodeURIComponent(JSON.stringify(next)), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  })
  revalidatePath("/wishlist")
  revalidatePath("/", "layout")
  return { saved: !saved, count: next.length }
}

/** Real products for the saved handles, priced for the active market. */
export async function getWishlistProducts(): Promise<Product[]> {
  const handles = await getWishlist()
  if (!handles.length) return []
  const region = await getActiveRegion()
  const client = await clientForRegion(region)
  const res = (await client.store.product.list({
    handle: handles,
    limit: MAX,
    region_id: region.id,
    fields: "*variants.calculated_price,*images",
  })) as unknown as { products: Product[] }
  const byHandle = new Map((res.products ?? []).map((p) => [p.handle, p]))
  return handles.map((h) => byHandle.get(h)).filter((p): p is Product => Boolean(p))
}
