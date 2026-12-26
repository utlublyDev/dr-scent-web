"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { quickAdd } from "@/lib/cart"
import { useCartUI } from "./cart-ui"

/**
 * Buy box: format chips, one-time vs Subscribe & Save, quantity, add to cart.
 * The add goes through the same Server Action as the cards, so the line item — and any
 * subscription intent stored on its metadata — is written against the live Medusa API.
 */
export function PdpBuy({
  variants,
  currency,
  copy,
}: {
  variants: { id: string; title: string; amount: number | null; inStock: boolean }[]
  currency: string
  copy: {
    oneTime: string
    oneTimeSub: string
    save: string
    saveSub: string
    add: string
    adding: string
    added: string
    soldOut: string
    qty: string
    price: string
  }
}) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "")
  const [qty, setQty] = useState(1)
  const [plan, setPlan] = useState<"once" | "monthly">("once")
  const [pending, startTransition] = useTransition()
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { open, pulse } = useCartUI()
  const router = useRouter()

  const selected = variants.find((v) => v.id === variantId) ?? variants[0]
  const money = (n: number | null) =>
    n === null || n === undefined
      ? "—"
      : new Intl.NumberFormat("en-AE", {
          style: "currency",
          currency: currency.toUpperCase(),
          maximumFractionDigits: n % 1 === 0 ? 0 : 2,
        }).format(n)

  const subscribed = selected?.amount != null ? Math.round(selected.amount * 0.85 * 100) / 100 : null

  return (
    <div className="ds-buybox">
      {variants.length > 1 && (
        <>
          <p className="ds-opt-label">Format</p>
          <div className="ds-chips">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`ds-chip${v.id === variantId ? " ds-active" : ""}`}
                onClick={() => setVariantId(v.id)}
                disabled={!v.inStock}
                aria-pressed={v.id === variantId}
              >
                {v.title}
              </button>
            ))}
          </div>
        </>
      )}

      <p className="ds-opt-label">{copy.price}</p>
      <div className="ds-purchase-toggle">
        <button
          type="button"
          className={`ds-purchase-opt${plan === "once" ? " ds-active" : ""}`}
          onClick={() => setPlan("once")}
          aria-pressed={plan === "once"}
        >
          <b>{copy.oneTime}</b>
          <span>{copy.oneTimeSub}</span>
          <span className="ds-p">{money(selected?.amount ?? null)}</span>
        </button>
        <button
          type="button"
          className={`ds-purchase-opt${plan === "monthly" ? " ds-active" : ""}`}
          onClick={() => setPlan("monthly")}
          aria-pressed={plan === "monthly"}
        >
          <b>{copy.save}</b>
          <span>{copy.saveSub}</span>
          <span className="ds-p">{money(subscribed)}</span>
        </button>
      </div>

      <div className="ds-qty-row">
        <div className="ds-qty">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={`${copy.qty} −`}>
            −
          </button>
          <b>{qty}</b>
          <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label={`${copy.qty} +`}>
            +
          </button>
        </div>
        <button
          className={`ds-btn ds-btn-gold ${done ? "ds-added" : ""}`}
          type="button"
          disabled={pending || !selected?.inStock}
          onClick={() =>
            startTransition(async () => {
              if (!selected) return
              const res = await quickAdd(selected.id, qty, plan)
              if (res.ok) {
                setError(null)
                setDone(true)
                pulse()
                open()
                router.refresh()
                setTimeout(() => setDone(false), 1800)
              } else {
                setError(res.error ?? "error")
              }
            })
          }
        >
          {selected?.inStock === false
            ? copy.soldOut
            : pending
              ? copy.adding
              : done
                ? `✓ ${copy.added}`
                : copy.add}
        </button>
      </div>
      {error && <p className="ds-fineprint" style={{ color: "var(--danger)" }}>{error}</p>}
    </div>
  )
}
