"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { submitOrderReview } from "@/lib/review-actions"

/**
 * "Rate this product" on a delivered order.
 *
 * The button only exists when the order's fulfilment reads as delivered (the parent decides), and
 * the write itself is verified server-side: the action forwards the order id and the backend
 * re-reads that order, refuses it if the product is not on it or it has not been delivered, and
 * refuses a second review of the same line. Nothing about "may I review" is decided here.
 */
export function ReviewOrderButton({
  productId,
  productHandle,
  productTitle,
  orderId,
  orderEmail,
  copy,
}: {
  productId: string
  productHandle: string
  productTitle: string
  orderId: string
  orderEmail: string | null
  copy: {
    btn: string
    title: string
    note: string
    rating: string
    headline: string
    body: string
    submit: string
    thanks: string
    already: string
    error: string
  }
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [done, setDone] = useState(false)
  const [already, setAlready] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  if (done) return <p className="ds-rv-done">{copy.thanks}</p>
  if (already) return <p className="ds-rv-done ds-muted">{copy.already}</p>

  if (!open) {
    return (
      <button type="button" className="ds-link-btn ds-rv-open" onClick={() => setOpen(true)}>
        {copy.btn}
      </button>
    )
  }

  return (
    <form
      className="ds-rv-form"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        setError(null)
        start(async () => {
          const res = await submitOrderReview({
            productId,
            productHandle,
            orderId,
            orderEmail,
            rating,
            title: String(fd.get("title") ?? ""),
            body: String(fd.get("body") ?? ""),
          })
          if (res.ok) {
            setDone(true)
            router.refresh()
            return
          }
          if (/already|duplicate/i.test(res.error)) {
            setAlready(true)
            return
          }
          setError(copy.error)
        })
      }}
      aria-label={`${copy.btn} — ${productTitle}`}
    >
      <b className="ds-rv-form-title">{copy.title}</b>

      <div className="ds-star-picker" role="radiogroup" aria-label={copy.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n}`}
            className={rating >= n ? "dv-active ds-active" : ""}
            onClick={() => setRating(n)}
          >
            ★
          </button>
        ))}
      </div>

      <input className="ds-input" name="title" placeholder={copy.headline} maxLength={80} aria-label={copy.headline} />
      <textarea
        className="ds-input"
        name="body"
        rows={2}
        maxLength={600}
        placeholder={copy.body}
        aria-label={copy.body}
        style={{ paddingBlock: 10, resize: "vertical" }}
      />

      <p className="ds-rv-form-note">{copy.note}</p>

      <div className="ds-rv-form-act">
        <button className="ds-btn ds-btn-gold" type="submit" disabled={pending}>
          {pending ? copy.submit : copy.submit}
        </button>
        <button type="button" className="ds-link-btn" onClick={() => setOpen(false)} disabled={pending}>
          ✕
        </button>
      </div>
      {error && (
        <p className="ds-fineprint" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </form>
  )
}
