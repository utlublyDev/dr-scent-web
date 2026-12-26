"use client"

import { useState } from "react"
import { addToCartFromForm } from "@/lib/cart"

/**
 * Buy box: purchase plan toggle (one-time vs Subscribe & Save), quantity, add to cart.
 * The plan is submitted with the line item so the cart knows it is a subscription.
 */
export function PdpBuy({
  variants,
  currency,
  formatMoney,
}: {
  variants: { id: string; title: string; amount: number | null; inStock: boolean }[]
  currency: string
  formatMoney?: never
}) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "")
  const [qty, setQty] = useState(1)
  const [plan, setPlan] = useState<"once" | "subscribe">("once")

  const selected = variants.find((v) => v.id === variantId) ?? variants[0]
  const money = (n: number | null) =>
    n === null
      ? "—"
      : new Intl.NumberFormat("en-AE", {
          style: "currency",
          currency: currency.toUpperCase(),
          maximumFractionDigits: n % 1 === 0 ? 0 : 2,
        }).format(n)

  const subscribed = selected?.amount != null ? Math.round(selected.amount * 0.85 * 100) / 100 : null

  return (
    <form action={addToCartFromForm} className="ds-buybox">
      {variants.length > 1 && (
        <>
          <p className="ds-opt-label">Format</p>
          <div className="ds-chips" style={{ marginBottom: 16 }}>
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`ds-chip${v.id === variantId ? " ds-active" : ""}`}
                onClick={() => setVariantId(v.id)}
                disabled={!v.inStock}
              >
                {v.title}
              </button>
            ))}
          </div>
        </>
      )}

      <p className="ds-opt-label">Purchase</p>
      <div className="ds-purchase-toggle">
        <button
          type="button"
          className={`ds-purchase-opt${plan === "once" ? " ds-active" : ""}`}
          onClick={() => setPlan("once")}
        >
          <b>One-time</b>
          <span className="ds-p">{money(selected?.amount ?? null)}</span>
        </button>
        <button
          type="button"
          className={`ds-purchase-opt${plan === "subscribe" ? " ds-active" : ""}`}
          onClick={() => setPlan("subscribe")}
        >
          <b>Subscribe &amp; Save 15%</b>
          <span className="ds-p">every month · {money(subscribed)}</span>
        </button>
      </div>

      <div className="ds-qty-row">
        <div className="ds-qty">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">
            −
          </button>
          <span>{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Increase">
            +
          </button>
        </div>
        <button className="ds-btn ds-btn-gold ds-btn-block" type="submit" disabled={!selected?.inStock}>
          {selected?.inStock === false ? "Out of stock" : "Add to cart"}
        </button>
      </div>

      <input type="hidden" name="variant_id" value={variantId} />
      <input type="hidden" name="quantity" value={qty} />
      <input type="hidden" name="plan" value={plan} />
    </form>
  )
}
