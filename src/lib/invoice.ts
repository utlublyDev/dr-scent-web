/**
 * Invoice model.
 *
 * Medusa has no invoice module — it records orders, payments and tax lines but issues no document.
 * So the storefront renders one from the order itself, which keeps it truthful: the numbers on the
 * invoice are the numbers the backend holds, and the payment stamp is derived from the payment
 * collection rather than assumed.
 *
 * Seller identity is configuration, never hard-coded: a VAT/TRN number is a legal identifier and
 * must not be invented. Fill these in .env.local and every invoice picks them up.
 */

export const SELLER = {
  name: process.env.INVOICE_SELLER_NAME ?? "Dr. Scent Perfumes Trading L.L.C.",
  address:
    process.env.INVOICE_SELLER_ADDRESS ?? "Dubai Mall, Fashion Avenue · Dubai · United Arab Emirates",
  email: process.env.INVOICE_SELLER_EMAIL ?? "care@dr-scent.com",
  phone: process.env.INVOICE_SELLER_PHONE ?? "",
  /** Tax Registration Number — deliberately blank until the real one is supplied. */
  trn: process.env.INVOICE_SELLER_TRN ?? "",
  website: process.env.INVOICE_SELLER_WEBSITE ?? "dr-scent.com",
}

export type PaymentState = "paid" | "authorized" | "pending" | "void" | "refunded"

export type InvoiceOrder = {
  id: string
  display_id?: number | null
  created_at?: string | null
  email?: string | null
  currency_code?: string | null
  item_subtotal?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  discount_total?: number | null
  total?: number | null
  payment_status?: string | null
  items?: {
    id: string
    product_title?: string | null
    title?: string | null
    variant_title?: string | null
    quantity: number
    unit_price?: number | null
    total?: number | null
  }[]
  shipping_methods?: { name?: string | null; amount?: number | null }[] | null
  shipping_address?: {
    first_name?: string | null
    last_name?: string | null
    company?: string | null
    address_1?: string | null
    address_2?: string | null
    city?: string | null
    postal_code?: string | null
    country_code?: string | null
    phone?: string | null
  } | null
  payment_collections?: {
    status?: string | null
    amount?: number | null
    payments?: { amount?: number | null; provider_id?: string | null; captured_at?: string | null }[] | null
  }[] | null
}

/** Deterministic, human-quotable number: DRS-2026-00015. */
export function invoiceNumber(order: { display_id?: number | null; id: string; created_at?: string | null }) {
  const year = (order.created_at ? new Date(order.created_at) : new Date()).getFullYear()
  const seq = order.display_id ?? order.id.slice(-5)
  return `DRS-${year}-${String(seq).padStart(5, "0")}`
}

export function paymentState(order: InvoiceOrder): PaymentState {
  const s = (order.payment_status ?? "").toLowerCase()
  const captured = (order.payment_collections ?? [])
    .flatMap((c) => c.payments ?? [])
    .some((p) => Boolean(p.captured_at))
  if (s.includes("refund")) return "refunded"
  if (s.includes("cancel")) return "void"
  if (captured || s.includes("captured") || s.includes("paid") || s.includes("completed")) return "paid"
  if (s.includes("authoriz")) return "authorized"
  return "pending"
}

/** Amount the shopper still owes on this document. */
export function amountDue(order: InvoiceOrder): number {
  const state = paymentState(order)
  if (state === "paid") return 0
  if (state === "void" || state === "refunded") return 0
  return order.total ?? 0
}

export function providerLabel(providerId: string | null | undefined, arabic = false) {
  const en: Record<string, string> = {
    pp_system_default: "System payment provider (test)",
    pp_stripe_stripe: "Card · Stripe",
    pp_tabby_tabby: "Tabby — pay in 4",
    pp_tamara_tamara: "Tamara — pay in 4",
  }
  const ar: Record<string, string> = {
    pp_system_default: "مزود دفع نظامي (اختباري)",
    pp_stripe_stripe: "بطاقة · Stripe",
    pp_tabby_tabby: "تابي — ٤ دفعات",
    pp_tamara_tamara: "تمارا — ٤ دفعات",
  }
  if (!providerId) return "—"
  return (arabic ? ar : en)[providerId] ?? providerId
}
