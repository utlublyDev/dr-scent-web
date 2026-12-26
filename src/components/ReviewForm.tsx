"use client"

import { useState } from "react"
import { submitReview } from "@/lib/review-actions"

/** Write-a-review form. Submits to a Server Action that writes a real row in the reviews table. */
export function ReviewForm({ productId, productHandle }: { productId: string; productHandle: string }) {
  const [rating, setRating] = useState(5)
  const [sent, setSent] = useState(false)

  return (
    <form
      action={async (fd) => {
        await submitReview(fd)
        setSent(true)
      }}
      className="ds-panel"
      style={{ display: "grid", gap: 12 }}
    >
      <p className="ds-eyebrow">Write a review</p>

      <div className="ds-chips">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={`ds-chip${rating === n ? " ds-active" : ""}`}
            onClick={() => setRating(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
          >
            {n} ★
          </button>
        ))}
      </div>

      <input className="ds-input" name="customer_name" placeholder="Your name" required maxLength={60} />
      <input className="ds-input" name="customer_email" type="email" placeholder="Email (for verified badge)" />
      <input className="ds-input" name="title" placeholder="Headline" maxLength={80} />
      <textarea className="ds-input" name="body" placeholder="How did it smell in your space?" rows={3} maxLength={600} />

      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="product_handle" value={productHandle} />

      <button className="ds-btn ds-btn-gold" type="submit">
        {sent ? "Thank you — published" : "Publish review"}
      </button>
    </form>
  )
}
