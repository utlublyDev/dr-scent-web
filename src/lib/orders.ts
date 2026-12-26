"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { medusa } from "./medusa"

/**
 * Order history without an account.
 *
 * Medusa only lists orders for an authenticated customer (`GET /store/orders` → 401 for guests),
 * but a single order is retrievable by id. So the storefront remembers the orders *this device*
 * placed, in a cookie of ids, and renders them from the live records — and a shopper who checked
 * out elsewhere can claim an order by pasting its id, which is verified against the email on the
 * order before it is added. Nothing is cached locally: every row is re-read from the backend.
 */
const ORDERS_COOKIE = "drscent_orders"
const MAX = 20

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

type RawOrder = {
  id: string
  display_id?: number | null
  created_at?: string | null
  status?: string | null
  fulfillment_status?: string | null
  currency_code?: string | null
  total?: number | null
  email?: string | null
  items?: { quantity?: number }[]
}

async function fetchOrder(id: string): Promise<RawOrder | null> {
  try {
    const res = await medusa.client.fetch<{ order: RawOrder }>(`/store/orders/${id}`, { method: "GET" })
    return res.order ?? null
  } catch {
    return null
  }
}

export async function getDeviceOrders(): Promise<OrderSummary[]> {
  const ids = await getStoredOrderIds()
  if (!ids.length) return []
  const orders = await Promise.all(ids.map(fetchOrder))
  return orders
    .filter((o): o is RawOrder => Boolean(o))
    .map((o) => ({
      id: o.id,
      displayId: o.display_id ?? o.id,
      createdAt: o.created_at ?? null,
      status: o.status ?? "pending",
      fulfillmentStatus: o.fulfillment_status ?? null,
      currency: o.currency_code ?? "aed",
      total: o.total ?? 0,
      items: (o.items ?? []).reduce((s, i) => s + (i.quantity ?? 1), 0),
      email: o.email ?? null,
    }))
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
