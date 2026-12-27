"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { BACKEND, medusa } from "./medusa"
import { getCustomer, getToken } from "./auth"

/**
 * Order history, for two kinds of shopper.
 *
 * Signed in  → the account's own orders, read from `GET /store/orders` with the customer's token.
 *              That endpoint is scoped to the token's actor, so it cannot return anyone else's
 *              order. A guest order placed on this device *with the same email* is folded in, since
 *              it is still this shopper's order and Medusa leaves guest orders without a customer.
 *
 * Guest      → only the orders this device placed, remembered in a cookie of ids. Nothing is
 *              cached locally: every row is re-read from the backend.
 *
 * The device cookie is never trusted to decide ownership for a signed-in shopper — it is filtered
 * against their email — and the order page re-checks ownership before rendering anything.
 */
const ORDERS_COOKIE = "drscent_orders"
const MAX = 20
const KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

export type OrderSummary = {
  id: string
  displayId: number | string
  createdAt: string | null
  status: string
  /** the shopper-facing state; `status` alone stays "pending" until the whole order closes */
  fulfillmentStatus: string | null
  currency: string
  total: number
  items: number
  email: string | null
}

type RawOrder = {
  id: string
  display_id?: number | null
  created_at?: string | null
  status?: string | null
  fulfillment_status?: string | null
  currency_code?: string | null
  total?: number | null
  email?: string | null
  customer_id?: string | null
  items?: { quantity?: number }[]
}

export async function getStoredOrderIds(): Promise<string[]> {
  const jar = await cookies()
  const raw = jar.get(ORDERS_COOKIE)?.value
  if (!raw) return []
  try {
    const parsed = JSON.parse(decodeURIComponent(raw))
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string").slice(0, MAX) : []
  } catch {
    return []
  }
}

async function writeOrderIds(ids: string[]) {
  const jar = await cookies()
  jar.set(ORDERS_COOKIE, encodeURIComponent(JSON.stringify(ids.slice(0, MAX))), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
}

/** Record a completed order so it shows up in the shopper's history. */
export async function rememberOrder(orderId: string) {
  if (!orderId) return
  const ids = await getStoredOrderIds()
  if (ids.includes(orderId)) return
  await writeOrderIds([orderId, ...ids])
  revalidatePath("/orders")
}

const toSummary = (o: RawOrder): OrderSummary => ({
  id: o.id,
  displayId: o.display_id ?? o.id,
  createdAt: o.created_at ?? null,
  status: o.status ?? "pending",
  fulfillmentStatus: o.fulfillment_status ?? null,
  currency: o.currency_code ?? "aed",
  total: o.total ?? 0,
  items: (o.items ?? []).reduce((s, i) => s + (i.quantity ?? 1), 0),
  email: o.email ?? null,
})

async function fetchOrder(id: string): Promise<RawOrder | null> {
  try {
    const res = await medusa.client.fetch<{ order: RawOrder }>(`/store/orders/${id}`, { method: "GET" })
    return res.order ?? null
  } catch {
    return null
  }
}

/** The signed-in customer's orders, straight from the backend — scoped by the bearer token. */
async function getAccountOrders(token: string): Promise<RawOrder[]> {
  try {
    const res = await fetch(`${BACKEND}/store/orders?limit=50&fields=*items,*fulfillments`, {
      headers: { "x-publishable-api-key": KEY, authorization: `Bearer ${token}` },
      cache: "no-store",
    })
    if (!res.ok) return []
    const data = (await res.json()) as { orders?: RawOrder[] }
    return data.orders ?? []
  } catch {
    return []
  }
}

/** Orders this device placed (guest history). */
export async function getDeviceOrders(): Promise<OrderSummary[]> {
  const ids = await getStoredOrderIds()
  if (!ids.length) return []
  const orders = await Promise.all(ids.map(fetchOrder))
  return orders.filter((o): o is RawOrder => Boolean(o)).map(toSummary)
}

/**
 * What the orders page renders.
 *  · signed in — the account's orders, plus any guest order on this device carrying the same email
 *  · guest     — this device's orders only
 */
export async function getMyOrders(): Promise<{ orders: OrderSummary[]; signedIn: boolean }> {
  const customer = await getCustomer()
  if (!customer) return { orders: await getDeviceOrders(), signedIn: false }

  const token = await getToken()
  const account = token ? await getAccountOrders(token) : []
  const email = (customer.email ?? "").toLowerCase()
  const seen = new Set(account.map((o) => o.id))

  const deviceIds = await getStoredOrderIds()
  const guestExtras = (await Promise.all(deviceIds.map(fetchOrder))).filter(
    (o): o is RawOrder => Boolean(o) && !seen.has(o!.id) && (o!.email ?? "").toLowerCase() === email
  )

  const all = [...account, ...guestExtras]
  all.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
  return { orders: all.map(toSummary), signedIn: true }
}

/**
 * One order, only for someone entitled to it.
 *  · signed in — must be the account's order (customer_id match; a guest order on the same email
 *                is also theirs), otherwise null
 *  · guest     — the id must be on this device's list, otherwise null
 * The page turns null into a 404, so an id alone is no longer enough to read an order.
 */
export async function getOrderForViewer<T = unknown>(id: string, fields: string): Promise<T | null> {
  const customer = await getCustomer()
  const token = await getToken()

  if (customer && token) {
    try {
      const res = await fetch(`${BACKEND}/store/orders/${id}?fields=${fields}`, {
        headers: { "x-publishable-api-key": KEY, authorization: `Bearer ${token}` },
        cache: "no-store",
      })
      if (res.ok) {
        const data = (await res.json()) as { order?: RawOrder }
        const order = data.order
        if (!order) return null
        const mine =
          order.customer_id === customer.id ||
          (!order.customer_id && (order.email ?? "").toLowerCase() === (customer.email ?? "").toLowerCase())
        return mine ? (order as T) : null
      }
    } catch {
      /* fall through to the device list — a token can be stale while the cookie is still valid */
    }
  }

  const ids = await getStoredOrderIds()
  if (!ids.includes(id)) return null
  const order = await fetchOrder(id)
  if (!order) return null
  /* A guest may read anything this device placed. A signed-in shopper may only read a device order
     that is theirs: either it is on their account, or it is a guest order carrying their email.
     So a shared browser cannot be used to read someone else's order just because they forgot to
     sign out. */
  if (customer) {
    const onAccount = order.customer_id === customer.id
    const theirGuestOrder =
      !order.customer_id && (order.email ?? "").toLowerCase() === (customer.email ?? "").toLowerCase()
    if (!onAccount && !theirGuestOrder) return null
  }
  return order as T
}

export type ClaimResult = { ok: boolean; error?: "notfound" | "email" | "invalid" }

/**
 * Import an order placed on another device/session: the id must exist AND the email supplied must
 * match the one on the order.
 */
export async function claimOrder(formData: FormData): Promise<void> {
  const id = String(formData.get("order_id") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  if (!id || !email) {
    revalidatePath("/orders")
    return
  }
  const order = await fetchOrder(id)
  if (!order) {
    revalidatePath("/orders")
    return
  }
  if ((order.email ?? "").toLowerCase() !== email) {
    revalidatePath("/orders")
    return
  }
  await rememberOrder(order.id)
  revalidatePath("/orders")
}
