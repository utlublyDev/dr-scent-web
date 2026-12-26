"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { medusa } from "./medusa"
import { getDefaultRegion } from "./data"
import type { Cart } from "./types"

const CART_COOKIE = "drscent_cart_id"

export async function getCartId() {
  const jar = await cookies()
  return jar.get(CART_COOKIE)?.value ?? null
}

async function setCartId(id: string) {
  const jar = await cookies()
  jar.set(CART_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" })
}

/** Retrieve the current cart, or null when there is none / it no longer exists. */
export async function getCart(): Promise<Cart | null> {
  const id = await getCartId()
  if (!id) return null
  try {
    const res = (await medusa.store.cart.retrieve(id, {
      fields: "*items,*items.variant",
    })) as unknown as { cart: Cart }
    return res.cart ?? null
  } catch {
    return null
  }
}

export async function addToCart(variantId: string, quantity = 1) {
  let cart = await getCart()
  if (!cart) {
    const region = await getDefaultRegion()
    const created = (await medusa.store.cart.create({ region_id: region.id })) as unknown as { cart: Cart }
    cart = created.cart
    await setCartId(cart.id)
  }
  await medusa.store.cart.createLineItem(cart.id, { variant_id: variantId, quantity })
  revalidatePath("/cart")
  redirect("/cart")
}

export async function updateLineItem(lineId: string, quantity: number) {
  const cart = await getCart()
  if (!cart) return
  if (quantity <= 0) {
    await medusa.store.cart.deleteLineItem(cart.id, lineId)
  } else {
    await medusa.store.cart.updateLineItem(cart.id, lineId, { quantity })
  }
  revalidatePath("/cart")
}

export async function removeLineItem(lineId: string) {
  const cart = await getCart()
  if (!cart) return
  await medusa.store.cart.deleteLineItem(cart.id, lineId)
  revalidatePath("/cart")
}

/**
 * Complete the checkout against the UAE market:
 * address -> shipping option -> payment collection/session -> complete.
 * The system payment provider is used so the demo needs no external keys;
 * swapping in Stripe/Tabby later is a provider id change, not a rewrite.
 */
export async function checkout(formData: FormData) {
  const cart = await getCart()
  if (!cart) throw new Error("No cart to check out")

  const email = String(formData.get("email") ?? "demo@dr-scent.test")
  const address = {
    first_name: String(formData.get("first_name") ?? "Demo"),
    last_name: String(formData.get("last_name") ?? "Buyer"),
    address_1: String(formData.get("address_1") ?? "Dubai Mall, Fashion Avenue"),
    city: String(formData.get("city") ?? "Dubai"),
    country_code: String(formData.get("country_code") ?? "ae").toLowerCase(),
    postal_code: String(formData.get("postal_code") ?? "00000"),
    phone: String(formData.get("phone") ?? "+971500000000"),
  }

  await medusa.store.cart.update(cart.id, { email, shipping_address: address })

  const { shipping_options } = await medusa.store.fulfillment.listCartOptions({ cart_id: cart.id })
  const option = shipping_options[0]
  if (!option) throw new Error("No shipping option available for this cart")

  await medusa.store.cart.addShippingMethod(cart.id, { option_id: option.id })

  const { payment_collection } = await medusa.store.payment.initiatePaymentSession(cart, {
    provider_id: "pp_system_default",
  })

  await medusa.client.fetch(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    method: "POST",
    body: { provider_id: "pp_system_default" },
  })

  const res = await medusa.client.fetch<{ type: string; order?: { id: string } }>(
    `/store/carts/${cart.id}/complete`,
    { method: "POST", body: {} }
  )

  const jar = await cookies()
  jar.delete(CART_COOKIE)
  revalidatePath("/")

  const orderId = res.order?.id
  redirect(orderId ? `/order/${orderId}` : "/?placed=1")
}
