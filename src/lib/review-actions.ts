"use server"

import { revalidatePath } from "next/cache"
import { postReview } from "./catalog"

/** Server Action behind the PDP review form; writes a real review row through the store API. */
export async function submitReview(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "")
  const handle = String(formData.get("product_handle") ?? "")
  const name = String(formData.get("customer_name") ?? "").trim()
  const email = String(formData.get("customer_email") ?? "").trim()
  const rating = Number(formData.get("rating") ?? 0)
  const title = String(formData.get("title") ?? "").trim()
  const body = String(formData.get("body") ?? "").trim()

  if (!productId || !name || !rating) return
  await postReview(productId, {
    customer_name: name,
    customer_email: email || undefined,
    rating,
    title: title || undefined,
    body: body || undefined,
  })

  revalidatePath(`/product/${handle}`)
}
