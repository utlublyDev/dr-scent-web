/**
 * Delivery is free above this goods value per market — mirrors the announcement bar.
 * Kept out of the server-action module because "use server" files may only export async functions.
 */
export const FREE_OVER: Record<string, number> = {
  aed: 250,
  sar: 250,
  qar: 250,
  kwd: 20,
  bhd: 25,
  omr: 25,
}

export function freeOver(currency: string | null | undefined) {
  return FREE_OVER[(currency ?? "aed").toLowerCase()] ?? 250
}
