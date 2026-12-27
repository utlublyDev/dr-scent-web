"use server"

import { revalidatePath } from "next/cache"
import { postReview } from "./catalog"

export type ReviewResult = { ok: true } | { ok: false; error: string }

/**
 * The only way a review can be written: from a delivered order.
 *
 * The storefront never decides this on its own — it forwards the order id and, for a guest, the
 * email the order was placed with, and the backend re-reads that order and refuses unless it
 * contains the product and its fulfilment reads as delivered. A tampered form therefore buys
 * nothing: `order_id` is a claim the server verifies, not a credential.
 */
export async function submitOrderReview(input: {
  productId: string
  productHandle: string
  orderId: string
  orderEmail: string | null
  rating: number
  title?: string
  body?: string
}): Promise<ReviewResult> {
  const rating = Math.round(Number(input.rating))
  if (!input.productId || !input.orderId) return { ok: false, error: "missing" }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return { ok: false, error: "rating" }

  const res = await postReview(input.productId, {
    order_id: input.orderId,
    customer_email: input.orderEmail ?? undefined,
    rating,
    title: input.title?.trim() || undefined,
    body: input.body?.trim() || undefined,
  })

  if (!res.ok) return { ok: false, error: res.error ?? "failed" }

  revalidatePath("/orders")
  revalidatePath(`/order/${input.orderId}`)
  revalidatePath(`/product/${input.productHandle}`)
  revalidatePath("/")
  return { ok: true }
}
