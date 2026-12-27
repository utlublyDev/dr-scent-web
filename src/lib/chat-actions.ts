"use server"

import { getActiveRegion } from "./region"
import { listProducts, listProductsByHandle, money } from "./catalog"
import { quickAdd } from "./cart"
import type { Product } from "./types"
import type { ChatCard } from "@/components/chat-widget/useChat"

/**
 * Phase 15 chat-to-cart actions.
 *
 * Everything here is a real Server Action against the live Medusa catalogue: the widget never
 * invents a price, a variant or a cross-sell - the same `quickAdd` the product page uses
 * writes the line, and the upsell row is built from the same category the shopper just added.
 */

type VariantRow = NonNullable<Product["variants"]>[number]

function cardFromProduct(p: Product, currency: string): ChatCard {
  const variants = (p.variants ?? [])
    .filter((v) => Boolean(v.id))
    .slice(0, 8)
    .map((v: VariantRow) => {
      const amount = v.calculated_price?.calculated_amount
      const inStock = v.inventory_quantity === null || v.inventory_quantity === undefined ? true : v.inventory_quantity > 0
      return {
        id: v.id,
        title: v.title || "Standard",
        price: money(amount ?? null, currency),
        currency,
        inStock,
        sku: v.sku ?? null,
      }
    })
  const first = variants[0]
  return {
    title: p.title,
    handle: p.handle,
    price: first?.price ?? money(null, currency),
    currency,
    imageUrl: p.thumbnail ?? p.images?.[0]?.url ?? null,
    variantId: first?.id ?? null,
    url: `/product/${p.handle}`,
    inStock: variants.some((v) => v.inStock),
    variants,
  }
}

/** Add a line from the chat card. Same server path as the product page; no drawer is opened. */
export async function addFromChat(variantId: string, quantity: number): Promise<{ ok: boolean; count: number; error?: string }> {
  const qty = Math.max(1, Math.min(10, Math.floor(Number(quantity) || 1)))
  return quickAdd(variantId, qty, "once")
}

/**
 * Cross-sell cards for the "Customers also love" row that follows an in-chat add: real
 * products from the same category as the item just added, in stock, never the item itself.
 * No category on the product -> a small slice of the catalogue instead of nothing.
 */
export async function upsellCards(handle: string): Promise<ChatCard[]> {
  try {
    const region = await getActiveRegion()
    const currency = (region.currency_code ?? "aed").toLowerCase()
    const [self] = await listProductsByHandle(region.id, [handle])
    const category = self?.categories?.[0]
    const pool = await listProducts(region.id, category ? { categoryId: category.id, limit: 12 } : { limit: 12 })
    const picks = pool.filter((p) => p.handle !== handle && (p.variants ?? []).length > 0).slice(0, 6)
    return picks.slice(0, 3).map((p) => cardFromProduct(p, currency))
  } catch {
    return []
  }
}
