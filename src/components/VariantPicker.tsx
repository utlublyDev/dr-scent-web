"use client"

import { useMemo, useState } from "react"
import { addToCartFromForm } from "@/lib/cart"

type PickerVariant = {
  id: string
  title: string
  amount: number | null
  sku?: string | null
  inStock: boolean
}

/**
 * Variant selector. Selection is client state; the submit is a Server Action, so the cart is still
 * written server-side against the live Medusa API (no client fetch, no optimistic stock lying).
 */
export function VariantPicker({
  variants,
  currency,
}: {
  variants: PickerVariant[]
  currency: string
}) {
  const formatMoney = (amount: number | null) => {
    if (amount === null || amount === undefined) return "—"
    return new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount)
  }
  const firstAvailable = useMemo(
    () => variants.find((v) => v.inStock)?.id ?? variants[0]?.id ?? "",
    [variants]
  )
  const [selectedId, setSelectedId] = useState(firstAvailable)
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0]

  if (!variants.length) {
    return <p className="text-sm text-[var(--color-muted)]">No purchasable variant.</p>
  }

  return (
    <form action={addToCartFromForm} className="space-y-5">
      <input type="hidden" name="variant_id" value={selected?.id ?? ""} />
      <input type="hidden" name="quantity" value={1} />

      <div>
        <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)]">
          Choose {variants[0]?.title?.length ? "option" : "variant"}
        </p>
        <div className="flex flex-wrap gap-2">
          {variants.map((v) => {
            const active = v.id === selected?.id
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedId(v.id)}
                disabled={!v.inStock}
                className={[
                  "border px-4 py-2.5 text-xs tracking-[0.1em] uppercase transition",
                  active
                    ? "border-[var(--color-gold)] text-[var(--color-gold)]"
                    : "border-[var(--color-line)] text-[var(--color-muted)] hover:border-[var(--color-muted)]",
                  v.inStock ? "" : "cursor-not-allowed line-through opacity-40",
                ].join(" ")}
                aria-pressed={active}
              >
                {v.title}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex items-baseline justify-between border-t border-[var(--color-line)] pt-5">
        <span className="text-2xl text-[var(--color-gold)]">
          {formatMoney(selected?.amount ?? null)}
        </span>
        <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
          {currency.toUpperCase()}
        </span>
      </div>

      <button
        type="submit"
        disabled={!selected?.inStock}
        className="w-full border border-[var(--color-gold)] px-6 py-3.5 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] transition hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {selected?.inStock ? "Add to cart" : "Out of stock"}
      </button>

      <p className="text-[11px] text-[var(--color-muted)]">
        Availability is checked server-side against this market&apos;s locations when the line item is
        created.
      </p>
    </form>
  )
}
