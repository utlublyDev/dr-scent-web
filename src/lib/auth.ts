"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { cache } from "react"
import { BACKEND } from "./medusa"
import { AUTH_COOKIE } from "./cookies"

/**
 * Customer accounts against Medusa's own auth provider (emailpass).
 *
 * The flow is the documented v2 one, verified against this backend:
 *   1. POST /auth/customer/emailpass/register  -> identity token (no actor yet)
 *   2. POST /store/customers  (Bearer)         -> creates the customer and links the identity
 *   3. POST /auth/customer/emailpass           -> session token whose actor is that customer
 *   4. GET  /store/customers/me (Bearer)       -> the signed-in customer
 *
 * The token lives in an httpOnly cookie; nothing about the session is trusted from the client.
 */
const KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

type Customer = {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  created_at?: string | null
}

async function call<T>(
  path: string,
  init: { method?: string; body?: unknown; token?: string } = {}
): Promise<{ status: number; data: T | null }> {
  try {
    const res = await fetch(`${BACKEND}${path}`, {
      method: init.method ?? "GET",
      headers: {
        "x-publishable-api-key": KEY,
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    })
    const text = await res.text()
    return { status: res.status, data: text ? (JSON.parse(text) as T) : null }
  } catch {
    return { status: 0, data: null }
  }
}

export async function getToken(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(AUTH_COOKIE)?.value ?? null
}

/** The signed-in customer, resolved once per request. Returns null for guests / stale tokens. */
export const getCustomer = cache(async (): Promise<Customer | null> => {
  const token = await getToken()
  if (!token) return null
  const { status, data } = await call<{ customer: Customer }>("/store/customers/me", { token })
  if (status !== 200 || !data?.customer) return null
  return data.customer
})

async function setToken(token: string) {
  const jar = await cookies()
  jar.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
}

/** Only same-origin paths are valid post-auth targets (`//evil.com` or absolute URLs are refused). */
function safeNext(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account"
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")
  const next = safeNext(String(formData.get("next") ?? "/account"))

  if (!email || !password) redirect(`/account/login?error=missing&next=${encodeURIComponent(next)}`)

  const { status, data } = await call<{ token?: string }>("/auth/customer/emailpass", {
    method: "POST",
    body: { email, password },
  })
  if (status !== 200 || !data?.token) {
    redirect(`/account/login?error=credentials&next=${encodeURIComponent(next)}`)
  }

  await setToken(data!.token!)
  revalidatePath("/", "layout")
  redirect(next)
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")
  const first = String(formData.get("first_name") ?? "").trim()
  const last = String(formData.get("last_name") ?? "").trim()
  const next = safeNext(String(formData.get("next") ?? "/account"))

  if (!email || password.length < 8) redirect(`/account/register?error=weak&next=${encodeURIComponent(next)}`)

  // 1. identity
  const reg = await call<{ token?: string }>("/auth/customer/emailpass/register", {
    method: "POST",
    body: { email, password },
  })
  if (reg.status !== 200 || !reg.data?.token) {
    redirect(`/account/register?error=exists&next=${encodeURIComponent(next)}`)
  }

  // 2. customer record, linked to that identity
  const created = await call<{ customer?: Customer }>("/store/customers", {
    method: "POST",
    token: reg.data!.token!,
    body: { email, first_name: first || undefined, last_name: last || undefined },
  })
  if (created.status !== 200) {
    redirect(`/account/register?error=failed&next=${encodeURIComponent(next)}`)
  }

  // 3. a token that actually carries the customer as its actor
  const login = await call<{ token?: string }>("/auth/customer/emailpass", {
    method: "POST",
    body: { email, password },
  })
  if (login.status !== 200 || !login.data?.token) {
    redirect(`/account/login?error=credentials&next=${encodeURIComponent(next)}`)
  }

  await setToken(login.data!.token!)
  revalidatePath("/", "layout")
  redirect(next)
}

export async function signOut() {
  const jar = await cookies()
  jar.delete(AUTH_COOKIE)
  revalidatePath("/", "layout")
  redirect("/")
}

/** Orders that belong to the signed-in customer (server-side; the token never leaves this process). */
export async function getAccountOrders() {
  const token = await getToken()
  if (!token) return null
  const { status, data } = await call<{
    orders: {
      id: string
      display_id?: number | null
      created_at?: string | null
      status?: string | null
      currency_code?: string | null
      total?: number | null
      items?: { quantity?: number }[]
    }[]
  }>("/store/orders?limit=20&fields=id,display_id,created_at,status,currency_code,total,*items", { token })
  if (status !== 200 || !data?.orders) return null
  return data.orders
}

export type { Customer }
