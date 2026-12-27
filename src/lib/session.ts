"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { LOCALE_COOKIE, type Locale } from "./i18n"
import { SPACE_COOKIE } from "./cookies"

/** Switch the interface language. The direction comes from the locale, so RTL mirrors everything. */
export async function setLocale(formData: FormData) {
  const wanted = String(formData.get("locale") ?? "en")
  const next: Locale = wanted === "ar" ? "ar" : "en"
  const jar = await cookies()
  jar.set(LOCALE_COOKIE, next, {
    httpOnly: false, // readable by the client so <html lang/dir> can be corrected before paint
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  const back = String(formData.get("from") ?? "/")
  revalidatePath("/", "layout")
  redirect(back)
}

/**
 * Same switch without the redirect — used by the header toggle, which stays on the page and simply
 * refreshes it. A redirect would round-trip through the router's cache and could hand back the
 * previous language's markup.
 */
export async function switchLocale(wanted: string): Promise<Locale> {
  const next: Locale = wanted === "ar" ? "ar" : "en"
  const jar = await cookies()
  jar.set(LOCALE_COOKIE, next, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath("/", "layout")
  return next
}

/**
 * Anonymous "scent space" id.
 *
 * Devices, loyalty and subscriptions need an identity before a shopper ever signs in. Rather than
 * inventing an account, every visitor gets a random space id in a cookie; the backend rows (device
 * pairings, points ledger, subscriptions) hang off it and are linked to a customer the moment one
 * exists. Nothing is stored on the client, so it can be verified server-side.
 */
export async function getSpaceId(): Promise<string> {
  const jar = await cookies()
  return jar.get(SPACE_COOKIE)?.value ?? ""
}

export async function ensureSpaceId(): Promise<string> {
  const jar = await cookies()
  const existing = jar.get(SPACE_COOKIE)?.value
  if (existing) return existing
  const id = `sp_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`
  jar.set(SPACE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  return id
}
