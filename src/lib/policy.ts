import { BACKEND, keyForRegion } from "./medusa"
import { FREE_OVER } from "./shipping"

/**
 * Delivery policy for one market, read from Medusa region metadata (Phase 15).
 *
 * Single source of truth: `seed_delivery_policy.mjs` writes `metadata.delivery` on every
 * region (free_over, eta_min_days, eta_max_days, cod, cod_fee). The storefront free-shipping
 * bar, the drawer, the checkout and the agent all read the same fields - a threshold change
 * in Medusa admin changes every surface without a code edit.
 *
 * The fee itself is not here: it is the paid shipping option's price (read from the cart's
 * fulfilment options where a cart exists). FREE_OVER stays as a last-resort fallback for a
 * region that has not been seeded.
 */
export type DeliveryPolicy = {
  currency: string
  /** goods value from which delivery is free */
  freeOver: number
  etaMin: number | null
  etaMax: number | null
  /** cash on delivery offered in this market */
  cod: boolean
  codFee: number
  /** online payment providers enabled on the region (none today: manual COD only) */
  onlineProviders: string[]
  /** which config answered - `fallback` means the region metadata was missing */
  source: "region.metadata" | "fallback"
}

type RegionRow = {
  id: string
  name?: string
  currency_code?: string
  metadata?: {
    delivery?: {
      free_over?: unknown
      eta_min_days?: unknown
      eta_max_days?: unknown
      cod?: unknown
      cod_fee?: unknown
    }
  } | null
  payment_providers?: { id?: string; is_enabled?: boolean }[] | null
}

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN
  return Number.isFinite(n) ? n : null
}

export async function getDeliveryPolicy(
  region?: { id?: string | null; currency_code?: string | null } | null,
  locale: "en" | "ar" = "en"
): Promise<DeliveryPolicy> {
  const currency = (region?.currency_code ?? "aed").toLowerCase()
  const fallback: DeliveryPolicy = {
    currency,
    freeOver: FREE_OVER[currency] ?? 250,
    etaMin: null,
    etaMax: null,
    cod: true,
    codFee: 0,
    onlineProviders: [],
    source: "fallback",
  }
  try {
    // No `fields` filter: measured live, `*metadata` on /store/regions returns nothing, while
    // the unfiltered region row carries metadata and payment_providers.
    const res = await fetch(`${BACKEND}/store/regions?limit=20`, {
      headers: { "x-publishable-api-key": keyForRegion({ currency_code: currency }), ...(locale === "ar" ? { "x-medusa-locale": "ar" } : {}) },
      cache: "no-store",
    })
    if (!res.ok) return fallback
    const body = (await res.json()) as { regions?: RegionRow[] }
    const regions = body.regions ?? []
    const row =
      (region?.id ? regions.find((r) => r.id === region.id) : undefined) ??
      regions.find((r) => (r.currency_code ?? "").toLowerCase() === currency)
    if (!row) return fallback
    const d = row.metadata?.delivery ?? {}
    const freeOver = num(d.free_over)
    const etaMin = num(d.eta_min_days)
    const etaMax = num(d.eta_max_days)
    const providers = (row.payment_providers ?? []).filter((p) => p?.id && p.is_enabled !== false)
    const manual = providers.some((p) => p.id === "pp_system_default")
    const online = providers.filter((p) => p.id !== "pp_system_default").map((p) => String(p.id))
    return {
      currency,
      freeOver: freeOver ?? fallback.freeOver,
      etaMin,
      etaMax,
      cod: manual && d.cod !== false,
      codFee: num(d.cod_fee) ?? 0,
      onlineProviders: online,
      source: freeOver !== null ? "region.metadata" : "fallback",
    }
  } catch {
    return fallback
  }
}

/** "3–5 business days" / "3–5 أيام عمل" from the policy's ETA window; null when unknown. */
export function etaLabel(policy: Pick<DeliveryPolicy, "etaMin" | "etaMax">, locale: "en" | "ar" = "en"): string | null {
  const { etaMin, etaMax } = policy
  if (etaMin === null || etaMax === null) return null
  if (locale === "ar") {
    return etaMin === etaMax ? `${etaMin} أيام عمل` : `${etaMin}–${etaMax} أيام عمل`
  }
  return etaMin === etaMax ? `${etaMin} business days` : `${etaMin}–${etaMax} business days`
}
