"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { CART_COOKIE, REGION_COOKIE } from "./cookies"
import { getRegions } from "./data"

/**
 * Switch the active market. Medusa carts are bound to a region at creation, so the cart cookie is
 * dropped — the shopper starts a fresh cart in the new currency rather than being charged in the
 * wrong one.
 */
export async function setRegion(formData: FormData) {
  const regionId = String(formData.get("region_id") ?? formData.get("region") ?? "")
  const regions = await getRegions()
  const target = regions.find((r) => r.id === regionId || r.currency_code === regionId.toLowerCase())
  if (!target) redirect("/")

  const jar = await cookies()
  jar.set(REGION_COOKIE, target.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  jar.delete(CART_COOKIE)

  revalidatePath("/", "layout")
  redirect("/shop")
}
