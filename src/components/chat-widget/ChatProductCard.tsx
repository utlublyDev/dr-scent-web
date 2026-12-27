"use client"

import Link from "next/link"
import { useCallback, useMemo, useState } from "react"
import { addFromChat } from "@/lib/chat-actions"
import type { ChatCard, ChatVariant } from "./useChat"
import type { ChatCopy } from "./copy"

/**
 * A product card inside the chat panel, with the Phase 15 in-chat add flow.
 *
 * - one variant  -> "Add to cart" writes the line directly;
 * - many variants -> the card expands into a picker (option chips, qty stepper, live total,
 *   Cancel / Confirm) and only Confirm writes the line;
 * - after the add  -> the card flips to "In your cart" and reports upward so the widget can
 *   show the confirmation bubble, the upsell row and the Checkout / Continue / View cart chips.
 * No drawer is opened from the chat: the line is real (server action) and the badge refreshes.
 */
export function ChatProductCard({
  card,
  copy,
  onAdded,
  compact = false,
}: {
  card: ChatCard
  copy: ChatCopy
  onAdded?: (card: ChatCard, variant: ChatVariant, qty: number) => void
  compact?: boolean
}) {
  const variants: ChatVariant[] = useMemo(() => {
    if (card.variants?.length) return card.variants
    if (!card.variantId) return []
    return [
      {
        id: card.variantId,
        title: "Standard",
        price: card.price,
        amount: amountOf(card.price),
        currency: card.currency,
        inStock: card.inStock,
        sku: null,
      },
    ]
  }, [card])

  const firstBuyable = variants.find((v) => v.inStock) ?? variants[0]
  const [variantId, setVariantId] = useState<string>(firstBuyable?.id ?? "")
  const [qty, setQty] = useState(1)
  const [picking, setPicking] = useState(false)
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selected = variants.find((v) => v.id === variantId) ?? firstBuyable
  const total = selected ? (selected.amount ?? amountOf(selected.price)) : null

  const money = useCallback(
    (n: number | null) => {
      if (n === null) return selected?.price ?? card.price
      return new Intl.NumberFormat("en-AE", {
        style: "currency",
        currency: (selected?.currency ?? card.currency ?? "aed").toUpperCase(),
        maximumFractionDigits: n % 1 === 0 ? 0 : 2,
      }).format(n)
    },
    [selected, card.currency, card.price]
  )

  const add = useCallback(
    async (v: ChatVariant | undefined, quantity: number) => {
      if (!v || !v.inStock) return
      setAdding(true)
      setError(null)
      try {
        const res = await addFromChat(v.id, quantity)
        if (res.ok) {
          setAdded(true)
          setPicking(false)
          setQty(1)
          onAdded?.(card, v, quantity)
        } else {
          setError(copy.addFailed)
        }
      } catch {
        setError(copy.addFailed)
      } finally {
        setAdding(false)
      }
    },
    [card, copy.addFailed, onAdded]
  )

  const onPrimary = useCallback(() => {
    if (variants.length > 1 && !picking) {
      setPicking(true)
      setError(null)
      return
    }
    void add(selected, variants.length > 1 ? qty : 1)
  }, [variants.length, picking, selected, qty, add])

  return (
    <div className={`ds-chat-card-in ${compact ? "ds-chat-card-compact" : ""}`}>
      <Link className="ds-chat-card-media" href={card.url || `/product/${card.handle}`} tabIndex={-1} aria-hidden="true">
        {card.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="ds-chat-card-img" src={card.imageUrl} alt="" loading="lazy" />
        ) : (
          <span className="ds-chat-card-img ds-chat-card-mono" aria-hidden="true">
            {card.title.slice(0, 1)}
          </span>
        )}
        {!card.inStock && <span className="ds-chat-oos-badge">{copy.outOfStock}</span>}
      </Link>

      <div className="ds-chat-card-body">
        <Link className="ds-chat-card-title" href={card.url || `/product/${card.handle}`}>
          {card.title}
        </Link>
        <span className="ds-chat-card-price">{selected?.price ?? card.price}</span>

        {added ? (
          <span className="ds-chat-in-cart" role="status">
            <span aria-hidden="true">✓</span> {copy.inCart}
          </span>
        ) : !card.inStock ? (
          <span className="ds-chat-oos">{copy.outOfStock}</span>
        ) : picking && variants.length > 1 ? (
          <div className="ds-chat-picker" role="group" aria-label={copy.chooseOption}>
            <div className="ds-chat-variants">
              {variants.map((v) => {
                const active = v.id === selected?.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={`ds-chat-variant ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    disabled={!v.inStock}
                    title={!v.inStock ? copy.outOfStock : undefined}
                    onClick={() => setVariantId(v.id)}
                  >
                    {v.title}
                  </button>
                )
              })}
            </div>
            <div className="ds-chat-qty">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1 || adding}
                aria-label={copy.qtyMinus}
              >
                −
              </button>
              <b aria-live="polite">{qty}</b>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                disabled={qty >= 10 || adding}
                aria-label={copy.qtyPlus}
              >
                +
              </button>
            </div>
            <span className="ds-chat-total" aria-live="polite">
              {copy.total}: <b>{money(total === null ? null : total * qty)}</b>
            </span>
            <div className="ds-chat-picker-actions">
              <button type="button" className="ds-chat-chip" onClick={() => setPicking(false)} disabled={adding}>
                {copy.cancel}
              </button>
              <button type="button" className="ds-chat-add ds-chat-confirm" onClick={onPrimary} disabled={adding || !selected?.inStock}>
                {adding ? copy.adding : copy.confirmAdd}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="ds-chat-add" onClick={onPrimary} disabled={adding}>
            {adding ? copy.adding : copy.addToCart}
          </button>
        )}

        {error && (
          <span className="ds-chat-add-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}

/** "AED 19.95" -> 19.95, so the live total still works on a card without a numeric amount. */
function amountOf(price: string | null | undefined): number | null {
  if (!price) return null
  const m = price.replace(/,/g, "").match(/\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}
