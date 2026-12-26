"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { BACKEND, medusa } from "./medusa"
import { getActiveRegion } from "./region"
import { CART_COOKIE } from "./cookies"
import type { Cart } from "./types"
import { rememberOrder } from "./orders"
import { getCustomer, getToken } from "./auth"

// NB: line items already carry product_handle / product_title / variant_title / thumbnail.
// `+items.product.handle` is not a valid expansion and silently yields nothing.
const CART_FIELDS = "*items,+items.thumbnail,+items.variant,+items.metadata"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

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
    const res = (await medusa.store.cart.retrieve(id, { fields: CART_FIELDS })) as unknown as { cart: Cart }
    return res.cart ?? null
  } catch {
    return null
  }
}

async function ensureCart(): Promise<Cart> {
  const existing = await getCart()
  if (existing) return existing
  const region = await getActiveRegion()
  const created = (await medusa.store.cart.create({ region_id: region.id })) as unknown as { cart: Cart }
  await setCartId(created.cart.id)
  return created.cart
}

function countOf(cart: Cart | null) {
  return (cart?.items ?? []).reduce((s, i) => s + (i.quantity ?? 0), 0)
}

/**
 * Add a line and report back instead of navigating, so the cart drawer can slide in over the page
 * the shopper was reading. Returns the new basket count so the header badge can update instantly.
 */
export async function quickAdd(
  variantId: string,
  quantity = 1,
  plan: "once" | "monthly" = "once"
): Promise<{ ok: boolean; count: number; error?: string }> {
  if (!variantId) return { ok: false, count: 0, error: "variant_id missing" }
  try {
    const cart = await ensureCart()
    // Subscribe & Save records the cadence on the line so fulfilment and billing can act on it.
    const metadata = plan === "monthly" ? { subscription: "monthly", savings: "15%" } : undefined
    await medusa.store.cart.createLineItem(cart.id, {
      variant_id: variantId,
      quantity: quantity > 0 ? quantity : 1,
      ...(metadata ? { metadata } : {}),
    })
    const fresh = await getCart()
    revalidatePath("/", "layout")
    return { ok: true, count: countOf(fresh) }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not add to cart"
    return { ok: false, count: 0, error: message }
  }
}

/** Form-action wrapper (progressive enhancement when JS is off). */
export async function addToCartFromForm(formData: FormData) {
  const variantId = String(formData.get("variant_id") ?? "")
  const quantity = Number(formData.get("quantity") ?? 1)
  const plan = String(formData.get("plan") ?? "once")
  await quickAdd(variantId, quantity, plan === "monthly" ? "monthly" : "once")
  redirect("/cart")
}

export async function updateLineItem(lineId: string, quantity: number) {
  const cart = await getCart()
  if (!cart) return { ok: false, count: 0 }
  try {
    if (quantity <= 0) {
      await medusa.store.cart.deleteLineItem(cart.id, lineId)
    } else {
      await medusa.store.cart.updateLineItem(cart.id, lineId, { quantity })
    }
  } catch {
    return { ok: false, count: countOf(await getCart()) }
  }
  revalidatePath("/cart")
  revalidatePath("/", "layout")
  return { ok: true, count: countOf(await getCart()) }
}

export async function removeLineItem(lineId: string) {
  const cart = await getCart()
  if (!cart) return { ok: false, count: 0 }
  try {
    await medusa.store.cart.deleteLineItem(cart.id, lineId)
  } catch {
    return { ok: false, count: countOf(await getCart()) }
  }
  revalidatePath("/cart")
  revalidatePath("/", "layout")
  return { ok: true, count: countOf(await getCart()) }
}

/**
 * Complete the checkout against the ACTIVE market:
 * address -> shipping option for that region -> payment session -> complete.
 * The system payment provider keeps this key-free; Stripe / Tabby / Tamara is a provider-id change.
 */
/** Anything that is not a control-flow signal (redirect/notFound) becomes an inline notice. */
function rethrowIfControlFlow(e: unknown) {
  const digest = (e as { digest?: unknown })?.digest
  if (typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND")) {
    throw e
  }
}

export async function checkout(formData: FormData) {
  try {
    await completeCheckout(formData)
  } catch (e) {
    rethrowIfControlFlow(e)
    revalidatePath("/cart")
    const message = e instanceof Error ? e.message : "checkout failed"
    redirect(`/cart?error=${encodeURIComponent(message.slice(0, 70))}`)
  }
}

async function completeCheckout(formData: FormData) {
  const cart = await getCart()
  if (!cart) throw new Error("No cart to check out")

  const email = String(formData.get("email") ?? "demo@dr-scent.test").trim().toLowerCase()
  const country = String(formData.get("country_code") ?? "ae").toLowerCase()
  const address = {
    first_name: String(formData.get("first_name") ?? "Demo"),
    last_name: String(formData.get("last_name") ?? "Buyer"),
    address_1: String(formData.get("address_1") ?? "Dubai Mall, Fashion Avenue"),
    city: String(formData.get("city") ?? "Dubai"),
    country_code: country,
    postal_code: String(formData.get("postal_code") ?? "00000"),
    phone: String(formData.get("phone") ?? "+971000000000"),
  }

  // If the shopper is signed in, the order has to belong to their customer record — otherwise it
  // would sit in this device's history only, invisible to GET /store/orders for that account.
  // NB: `customer_id` is NOT an accepted field on cart update (400 "Unrecognized fields"); the store
  // API sets the customer on POST /store/carts/:id/customer, deriving it from the bearer token.
  const customer = await getCustomer()
  await medusa.store.cart.update(cart.id, {
    email: customer?.email ?? email,
    shipping_address: address,
  })
  const token = await getToken()
  if (token) {
    await fetch(`${BACKEND}/store/carts/${cart.id}/customer`, {
      method: "POST",
      headers: {
        "x-publishable-api-key": PUBLISHABLE_KEY,
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: "{}",
    }).catch(() => null)
  }

  const { shipping_options } = await medusa.store.fulfillment.listCartOptions({ cart_id: cart.id })
  const option = shipping_options[0]
  if (!option) {
    // A market with no service zone cannot be shipped. Send the shopper back with a reason rather
    // than throwing a runtime error at them.
    revalidatePath("/cart")
    redirect("/cart?error=shipping")
  }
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
  ).catch((e: unknown) => {
    const message = e instanceof Error ? e.message : "checkout failed"
    revalidatePath("/cart")
    redirect(`/cart?error=${encodeURIComponent(message.slice(0, 60))}`)
  })

  const jar = await cookies()
  jar.delete(CART_COOKIE)
  revalidatePath("/", "layout")
  revalidatePath("/cart")

  const orderId = res.order?.id
  // keep the order in this device's history before leaving the page
  if (orderId) await rememberOrder(orderId)
  redirect(orderId ? `/order/${orderId}` : "/?placed=1")
}
