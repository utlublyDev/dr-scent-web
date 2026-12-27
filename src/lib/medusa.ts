import Medusa from "@medusajs/js-sdk"
import { getLocale, type Locale } from "./i18n"

/**
 * Server-side Medusa client. All storefront calls go through Server Components / Server Actions,
 * so the browser never needs CORS to the backend (and the publishable key stays out of client JS
 * bundles even though it is public by design).
 *
 * A cart is bound to the sales channel that owns the publishable key that created it, and Medusa
 * reserves stock from that channel's stock locations. So every market that has its own warehouse
 * must also have its own key — one key for all markets would always reserve from the UAE warehouse.
 *
 * Content language is a second dimension: Medusa returns translated product titles/descriptions
 * only when the request carries `x-medusa-locale`, so the client is cached per (key, locale).
 */
const BASE = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"
export const BACKEND = BASE

const DEFAULT_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

/** Market → publishable key. Only markets listed here get their own channel/warehouse. */
export const MARKET_KEYS: Record<string, string | undefined> = {
  aed: process.env.NEXT_PUBLIC_MEDUSA_KEY_AE ?? DEFAULT_KEY,
  sar: process.env.NEXT_PUBLIC_MEDUSA_KEY_SA,
  qar: process.env.NEXT_PUBLIC_MEDUSA_KEY_QA,
  kwd: process.env.NEXT_PUBLIC_MEDUSA_KEY_KW, // Kuwait Storefront
  bhd: process.env.NEXT_PUBLIC_MEDUSA_KEY_BH,
  omr: process.env.NEXT_PUBLIC_MEDUSA_KEY_OM,
}

const clients = new Map<string, Medusa>()

function build(key: string, locale: Locale) {
  return new Medusa({
    baseUrl: BASE,
    publishableKey: key,
    // English is the source language: send no header so the catalogue's own values come back
    ...(locale === "en" ? {} : { globalHeaders: { "x-medusa-locale": locale } }),
  })
}

function cached(key: string, locale: Locale) {
  const id = `${key}|${locale}`
  const hit = clients.get(id)
  if (hit) return hit
  const client = build(key, locale)
  clients.set(id, client)
  return client
}

/** The publishable key for a market — for raw fetches that bypass the SDK client. */
export function keyForRegion(region?: { currency_code?: string | null } | null): string {
  const code = (region?.currency_code ?? "aed").toLowerCase()
  const key = MARKET_KEYS[code] || DEFAULT_KEY
  if (!key) throw new Error(`No publishable key configured for market "${code}"`)
  return key
}

/** The market-aware client for the visitor's language. Pass the active region where a market matters. */
export async function clientForRegion(region?: { currency_code?: string | null } | null): Promise<Medusa> {
  return cached(keyForRegion(region), await getLocale())
}

/** Market-agnostic client (default key) that still speaks the visitor's language. */
export async function storeClient(): Promise<Medusa> {
  return cached(DEFAULT_KEY, await getLocale())
}

/** Shared client at the source language — only for calls whose copy must stay canonical. */
export const medusa = build(DEFAULT_KEY, "en")
