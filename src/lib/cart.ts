"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { BACKEND, clientForRegion, keyForRegion, medusa, storeClient } from "./medusa"
import { titlesForHandles } from "./catalog"
import { getActiveRegion, getRegions } from "./region"
import { CART_COOKIE, REGION_COOKIE } from "./cookies"
import type { Cart } from "./types"
import { rememberOrder } from "./orders"
import { getCustomer, getToken } from "./auth"
import { FREE_OVER, freeOver } from "./shipping"

// NB: line items already carry product_handle / product_title / variant_title / thumbnail.
// `+items.product.handle` is not a valid expansion and silently yields nothing.
// The money columns (+shipping_total, +tax_total …) are what the checkout summary reads.
const CART_FIELDS =
  "*items,+shipping_total,+tax_total,+total,+subtotal,+item_subtotal,+discount_total,+shipping_methods,+shipping_address,+currency_code,+promotions"


export type CartTotals = {
  /** goods, VAT included (this is the number printed next to "Subtotal") */
  subtotal: number
  /** delivery, VAT included — 0 once the free-delivery threshold is met */
  delivery: number
  /** VAT already contained in subtotal + delivery */
  tax: number
  /** what the customer pays */
  total: number
  free: boolean
  threshold: number
  remaining: number
  currency: string
}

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
  // the cart inherits the sales channel of the key that creates it, and that channel decides which
  // warehouse reserves the stock — so the market's own key must create the cart
  const market = await clientForRegion(region)
  const created = (await market.store.cart.create({
    region_id: region.id,
  })) as unknown as { cart: Cart }
  await setCartId(created.cart.id)
  return created.cart
}

function countOf(cart: Cart | null) {
  return (cart?.items ?? []).reduce((s, i) => s + (i.quantity ?? 0), 0)
}

/**
 * Line items are snapshots: Medusa writes the product title in the language the shopper used when
 * the line was created, and never rewrites it (which is right for order history, wrong for a cart
 * that is now being viewed in Arabic). So the current language is looked up from the catalogue and
 * used only for display; the snapshot stays untouched on the record.
 */
export async function localizeCartTitles(cart: Cart | null): Promise<Record<string, string>> {
  const handles = [
    ...new Set((cart?.items ?? []).map((i) => i.product_handle ?? i.product?.handle ?? "").filter(Boolean)),
  ]
  if (!handles.length) return {}
  return titlesForHandles(handles)
}

/** Goods value, VAT included. `item.total` is gross once prices are tax-inclusive. */
function goodsGross(cart: Cart) {
  return (cart.items ?? []).reduce(
    (s, i) => s + (i.total ?? (i.unit_price ?? 0) * (i.quantity ?? 1)),
    0
  )
}

function totalsOf(cart: Cart): CartTotals {
  const currency = (cart.currency_code ?? "aed").toLowerCase()
  const threshold = FREE_OVER[currency] ?? 250
  const subtotal = goodsGross(cart)
  // totals are recomputed asynchronously; the attached method already carries its amount
  const stale = (cart.shipping_total ?? 0) <= 0 && (cart.shipping_methods?.length ?? 0) > 0
  const delivery = stale ? (cart.shipping_methods?.[0]?.amount ?? 0) : (cart.shipping_total ?? 0)
  const total = stale || !cart.total ? subtotal + delivery : cart.total
  return {
    subtotal,
    delivery,
    tax: cart.tax_total ?? 0,
    total,
    free: delivery <= 0,
    threshold,
    remaining: Math.max(0, threshold - subtotal),
    currency,
  }
}

/**
 * Medusa hands addresses back with their own `id` (plus timestamps) attached, and the store API
 * validates request bodies strictly — posting a fetched address straight back fails with
 * "Invalid request: Unrecognized fields: 'id'". So an address is always rebuilt field by field
 * before it is sent anywhere.
 */
type AddressLike = {
  first_name?: string | null
  last_name?: string | null
  company?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
  phone?: string | null
}

function addressBody(a: AddressLike | null | undefined): AddressLike | undefined {
  if (!a) return undefined
  const keys: (keyof AddressLike)[] = [
    "first_name",
    "last_name",
    "company",
    "address_1",
    "address_2",
    "city",
    "province",
    "postal_code",
    "country_code",
    "phone",
  ]
  const out: AddressLike = {}
  for (const k of keys) {
    const v = a[k]
    if (v !== null && v !== undefined && v !== "") out[k] = v
  }
  return out
}

/**
 * A cart can hold exactly one shipping method here, and the store API cannot delete one — so the
 * right option has to be chosen before a method is attached. When the basket crosses the
 * free-delivery threshold after a method already exists, the basket is rebuilt onto a fresh cart
 * with the same lines, which is the only swap the public API allows.
 */
async function syncShipping(cart: Cart): Promise<Cart> {
  const region = await getActiveRegion()
  let current = cart

  // the tax engine can only price VAT for a country, so give it one before asking for totals
  if (!current.shipping_address?.country_code) {
    const country = (region.countries?.[0]?.iso_2 ?? "ae").toLowerCase()
    const res = (await medusa.store.cart.update(current.id, {
      shipping_address: { country_code: country } as never,
    })) as unknown as { cart: Cart }
    current = { ...current, ...res.cart }
  }

  const threshold = FREE_OVER[(current.currency_code ?? "aed").toLowerCase()] ?? 250
  const wantFree = goodsGross(current) >= threshold

  const market = await clientForRegion({ currency_code: current.currency_code })
  const { shipping_options } = (await market.store.fulfillment.listCartOptions({
    cart_id: current.id,
  })) as unknown as {
    shipping_options: { id: string; calculated_price?: { calculated_amount?: number | null } | null }[]
  }
  const amount = (o: { calculated_price?: { calculated_amount?: number | null } | null }) =>
    o.calculated_price?.calculated_amount ?? 0
  const paid = shipping_options.find((o) => amount(o) > 0)
  const free = shipping_options.find((o) => amount(o) === 0)
  const desired = wantFree ? (free ?? paid) : (paid ?? free)
  if (!desired) return current

  const attached = current.shipping_methods?.[0]
  if (attached?.shipping_option_id === desired.id) return current

  if (!attached) {
    await market.store.cart.addShippingMethod(current.id, { option_id: desired.id })
  } else {
    const rebuilt = (await medusa.store.cart.create({
      region_id: current.region_id ?? region.id,
      email: current.email ?? undefined,
      // field-by-field: the fetched address carries its own id, which the API rejects
      shipping_address: addressBody(current.shipping_address) as never,
    } as never)) as unknown as { cart: Cart }
    for (const item of current.items ?? []) {
      if (!item.variant_id) continue
      await medusa.store.cart.createLineItem(rebuilt.cart.id, {
        variant_id: item.variant_id,
        quantity: item.quantity ?? 1,
        ...(item.metadata ? { metadata: item.metadata as Record<string, unknown> } : {}),
      })
    }
    await medusa.store.cart.addShippingMethod(rebuilt.cart.id, { option_id: desired.id })
    await setCartId(rebuilt.cart.id)
    current = rebuilt.cart
  }

  // totals are recomputed on the event bus, so an immediate read can still show zero — wait for them
  // totals are recomputed on the event bus; give it a moment, then let totalsOf() fall back to the
  // method's own amount so the first paint never shows "free" when the shopper owes delivery
  let last: Cart = current
  for (let i = 0; i < 4; i++) {
    const fresh = (await medusa.client.fetch<{ cart: Cart }>(
      `/store/carts/${current.id}?fields=${encodeURIComponent(CART_FIELDS)}`,
      { cache: "no-store" }
    )) as unknown as { cart: Cart }
    last = fresh.cart ?? last
    if ((last.shipping_total ?? 0) > 0 || amount(desired) === 0) break
    await new Promise((r) => setTimeout(r, 250))
  }
  return last
}

/** The cart as the checkout shows it: address + shipping attached, so delivery and VAT are real. */
export async function getCheckout(): Promise<{ cart: Cart; totals: CartTotals } | null> {
  const cart = await getCart()
  if (!cart || !cart.items?.length) return null
  try {
    const synced = await syncShipping(cart)
    return { cart: synced, totals: totalsOf(synced) }
  } catch (e) {
    // never break the basket over a delivery quote — but say why, so it can be fixed
    console.error("[checkout] could not price delivery/tax:", e)
    return { cart, totals: totalsOf(cart) }
  }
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
    // the line item snapshots the product title, so it is written in the shopper's language
    const store = await storeClient()
    await store.store.cart.createLineItem(cart.id, {
      variant_id: variantId,
      quantity: quantity > 0 ? quantity : 1,
      ...(metadata ? { metadata } : {}),
    })
    const fresh = await getCart()
    // price delivery + VAT now, not on the first cart render — the totals have settled by then
    if (fresh) await syncShipping(fresh).catch(() => null)
    revalidatePath("/", "layout")
    return { ok: true, count: countOf(await getCart()) }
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

/* ---------------------------------- market ------------------------------------- */

/**
 * Move the shopper to the market that actually contains their delivery country, keeping the basket.
 * A cart is region-bound (currency, prices, tax, service zone), so the basket is rebuilt into the
 * target region instead of being thrown away — otherwise a UAE shopper ordering to Qatar hits
 * "Country with code qa is not within region …" at the very last step.
 */
export async function switchMarket(formData: FormData) {
  const code = String(formData.get("country_code") ?? "").toLowerCase().trim()
  const regions = await getRegions()
  const target = regions.find((r) =>
    (r.countries ?? []).some((c) => (c.iso_2 ?? "").toLowerCase() === code)
  )
  if (!target) redirect("/cart?error=market")

  const jar = await cookies()
  const already = jar.get(REGION_COOKIE)?.value === target.id

  if (!already) {
    const old = await getCart()
    jar.set(REGION_COOKIE, target.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    })

    if (old?.items?.length) {
      const created = (await medusa.store.cart.create({ region_id: target.id })) as unknown as {
        cart: Cart
      }
      for (const item of old.items) {
        if (!item.variant_id) continue
        await medusa.store.cart
          .createLineItem(created.cart.id, {
            variant_id: item.variant_id,
            quantity: item.quantity ?? 1,
            ...(item.metadata ? { metadata: item.metadata as Record<string, unknown> } : {}),
          })
          .catch(() => null)
      }
      await setCartId(created.cart.id)
      const fresh = await getCart()
      if (fresh) await syncShipping(fresh).catch(() => null)
    } else {
      jar.delete(CART_COOKIE)
    }
  }

  revalidatePath("/", "layout")
  revalidatePath("/cart")
  redirect("/cart")
}

/* ---------------------------------- coupon ------------------------------------- */

export type CouponResult = { ok: boolean; code: string | null; discount: number; error?: string }

/** What POST /store/carts/:id/promotions echoes back — the promotions list is the only proof. */
type CouponCart = {
  cart?: { promotions?: { code?: string | null }[] | null; discount_total?: number | null }
}

/**
 * Push a code (or clear, when the string is empty) onto the basket and report what actually stuck.
 * A 200 is not proof the code landed: Medusa answers 200 with the cart untouched when the code is
 * draft, expired, not started yet or scoped to another market — only the returned cart's promotions
 * list tells the truth. Shared by the cart-page form and the drawer's inline box.
 */
export async function submitCoupon(code: string): Promise<CouponResult> {
  const cart = await getCart()
  if (!cart) return { ok: false, code: null, discount: 0, error: "empty-cart" }
  const wanted = code.trim()
  let res: CouponCart | null = null
  try {
    res = (await medusa.client.fetch(`/store/carts/${cart.id}/promotions`, {
      method: "POST",
      body: { promo_codes: wanted ? [wanted] : [] },
    })) as unknown as CouponCart
  } catch (e) {
    const message = e instanceof Error ? e.message : "invalid code"
    return {
      ok: false,
      code: null,
      discount: 0,
      error: /invalid/i.test(message) ? "invalid" : message.slice(0, 60),
    }
  }
  revalidatePath("/cart")
  revalidatePath("/", "layout")
  if (!wanted) return { ok: true, code: null, discount: 0 }
  const promos = res?.cart?.promotions ?? []
  const hit = promos.find((p) => (p.code ?? "").trim().toLowerCase() === wanted.toLowerCase())
  // an inactive/out-of-window code must say so, not silently render "applied" with nothing applied
  if (!hit) return { ok: false, code: null, discount: 0, error: "invalid" }
  return { ok: true, code: hit.code ?? wanted, discount: res?.cart?.discount_total ?? 0 }
}

/** Apply a promotion code from the checkout. An empty code clears whatever was applied. */
export async function applyCoupon(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim()
  const cart = await getCart()
  if (!cart) redirect("/cart")
  // an empty box means "clear whatever was applied", not a failed coupon
  if (!code) {
    await submitCoupon("")
    redirect("/cart")
  }
  const res = await submitCoupon(code)
  if (!res.ok) redirect(`/cart?coupon=${encodeURIComponent(res.error ?? "invalid")}`)
  redirect("/cart?coupon=applied")
}

export async function clearCoupon() {
  const cart = await getCart()
  if (cart) {
    await medusa.client.fetch(`/store/carts/${cart.id}/promotions`, {
      method: "POST",
      body: { promo_codes: [] },
    }).catch(() => null)
  }
  revalidatePath("/cart")
  redirect("/cart")
}

/* --------------------------------- checkout ----------------------------------- */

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
  const base = await getCart()
  if (!base) throw new Error("no-cart")
  if (!base.items?.length) throw new Error("empty")

  // the order cannot be placed without accepting the terms
  if (String(formData.get("terms") ?? "") !== "on") throw new Error("terms")

  const email = String(formData.get("email") ?? "demo@dr-scent.test").trim().toLowerCase()
  const country = String(formData.get("country_code") ?? "ae").toLowerCase()
  const address = {
    first_name: String(formData.get("first_name") ?? "Demo"),
    last_name: String(formData.get("last_name") ?? "Buyer"),
    address_1: String(formData.get("address_1") ?? "Dubai Mall, Fashion Avenue"),
    city: String(formData.get("city") ?? "Dubai"),
    country_code: country,
    postal_code: String(formData.get("postal_code") ?? "00000"),
    phone: String(formData.get("phone") ?? "+971****0000"),
  }

  // If the shopper is signed in, the order has to belong to their customer record — otherwise it
  // would sit in this device's history only, invisible to GET /store/orders for that account.
  // NB: `customer_id` is NOT an accepted field on cart update (400 "Unrecognized fields"); the store
  // API sets the customer on POST /store/carts/:id/customer, deriving it from the bearer token.
  const customer = await getCustomer()
  await medusa.store.cart.update(base.id, {
    email: customer?.email ?? email,
    shipping_address: address,
  })
  const token = await getToken()
  if (token) {
    await fetch(`${BACKEND}/store/carts/${base.id}/customer`, {
      method: "POST",
      headers: {
        "x-publishable-api-key": keyForRegion({ currency_code: base.currency_code }),
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: "{}",
    }).catch(() => null)
  }

  // the address above may change the tax country, so re-attach the right delivery option
  const cart = await syncShipping({ ...(await getCart())!, ...{ id: base.id } })
  if (!cart.shipping_methods?.length) {
    revalidatePath("/cart")
    redirect("/cart?error=shipping")
  }

  // only providers the backend actually serves can be chosen; the UI disables the rest
  const { payment_collection } = await medusa.store.payment.initiatePaymentSession(cart, {
    provider_id: "pp_system_default",
  })
  await medusa.client.fetch(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    method: "POST",
    body: { provider_id: "pp_system_default" },
  })

  const res = await medusa.client
    .fetch<{ type: string; order?: { id: string } }>(`/store/carts/${cart.id}/complete`, {
      method: "POST",
      body: {},
    })
    .catch((e: unknown) => {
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
