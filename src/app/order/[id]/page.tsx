import Link from "next/link"

// Next 16 (cacheComponents): this route reads live commerce data and must not be prerendered.
export const instant = false
import { notFound } from "next/navigation"
import { medusa } from "@/lib/medusa"

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  let order
  try {
    const res = await medusa.client.fetch<{ order: any }>(`/store/orders/${id}`, { method: "GET" })
    order = res.order
  } catch {
    notFound()
  }
  if (!order) notFound()

  const currency = (order.currency_code ?? "aed").toUpperCase()
  const fmt = (n: number | null | undefined) =>
    new Intl.NumberFormat("en-AE", { style: "currency", currency }).format(n ?? 0)

  return (
    <div className="mx-auto max-w-2xl py-20">
      <p className="eyebrow">Order confirmed</p>
      <h1 className="display mt-4 text-4xl">Thank you.</h1>
      <p className="mt-4 text-sm text-[var(--color-muted)]">
        Order <span className="text-[var(--color-text)]">#{order.display_id ?? id}</span> has been placed.
        Stock is now reserved at the fulfilling location until the warehouse ships it.
      </p>

      <ul className="mt-10 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
        {(order.items ?? []).map((item: any) => (
          <li key={item.id} className="flex items-center justify-between py-4 text-sm">
            <span>
              {item.product_title ?? item.title}
              {item.quantity > 1 ? ` × ${item.quantity}` : ""}
            </span>
            <span className="text-[var(--color-gold)]">
              {fmt((item.unit_price ?? 0) * (item.quantity ?? 0))}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-[var(--color-muted)]">Total</span>
          <span>{fmt(order.total)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--color-muted)]">Status</span>
          <span>{order.status ?? "pending"}</span>
        </div>
      </div>

      <Link
        href="/shop"
        className="mt-10 inline-block border border-[var(--color-gold)] px-6 py-3 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)]"
      >
        Continue shopping
      </Link>
    </div>
  )
}
