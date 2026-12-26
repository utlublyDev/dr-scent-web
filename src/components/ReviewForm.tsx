"use client"

import { useState } from "react"
import { submitReview } from "@/lib/review-actions"

/**
 * Write-a-review form. Submits to a Server Action that writes a real row in the reviews table and
 * re-checks the email against real orders for the verified badge.
 */
export function ReviewForm({
  productId,
  productHandle,
  copy,
}: {
  productId: string
  productHandle: string
  copy: {
    write: string
    rating: string
    name: string
    email: string
    title: string
    body: string
    submit: string
    thanks: string
  }
}) {
  const [rating, setRating] = useState(5)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      action={async (fd) => {
        try {
          await submitReview(fd)
          setSent(true)
          setError(null)
        } catch {
          setError("error")
        }
      }}
      className="ds-review-form"
      id="write"
    >
      <h3>{copy.write}</h3>
      <span className="ds-field">
        <span>{copy.rating}</span>
      </span>
      <div className="ds-star-picker" role="radiogroup" aria-label={copy.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            className={rating >= n ? "ds-active" : ""}
            onClick={() => setRating(n)}
            aria-label={`${n}`}
          >
            ★
          </button>
        ))}
      </div>

      <input className="ds-input" name="customer_name" placeholder={copy.name} required maxLength={60} aria-label={copy.name} />
      <input className="ds-input" name="customer_email" type="email" placeholder={copy.email} aria-label={copy.email} />
      <input className="ds-input" name="title" placeholder={copy.title} maxLength={80} aria-label={copy.title} />
      <textarea
        className="ds-input"
        name="body"
        placeholder={copy.body}
        rows={3}
        maxLength={600}
        aria-label={copy.body}
        style={{ paddingBlock: 10, resize: "vertical" }}
      />

      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="product_handle" value={productHandle} />

      <button className="ds-btn ds-btn-gold" type="submit" disabled={sent}>
        {sent ? copy.thanks : copy.submit}
      </button>
      {error && <p className="ds-fineprint" style={{ color: "var(--danger)" }}>Something went wrong — try again.</p>}
    </form>
  )
}
