import { cookies } from "next/headers"
import { REGION_COOKIE } from "./cookies"
import { getRegion, getRegions as fetchRegions } from "./data"
import type { Region } from "./types"

/** All markets on this backend (the header selector's option list). */
export async function getRegions(): Promise<Region[]> {
  return fetchRegions()
}

/**
 * The active market. The choice lives in a cookie so every Server Component reads the same value;
 * the cart is region-bound, so prefs.ts drops the cart when the market changes.
 */
export async function getActiveRegion(): Promise<Region> {
  const jar = await cookies()
  const id = jar.get(REGION_COOKIE)?.value
  return getRegion(id ?? undefined)
}

export async function getActiveRegionId(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(REGION_COOKIE)?.value ?? null
}
