"use client"

import { useEffect, useState, useTransition } from "react"
import { toggleWishlist } from "@/lib/wishlist"

/** Wishlist heart. Optimistic on the client, committed to the wishlist cookie server-side. */
export function WishButton({
  handle,
  saved,
  saveLabel,
  savedLabel,
  className = "ds-wish",
}: {
  handle: string
  saved: boolean
  saveLabel: string
  savedLabel: string
  className?: string
}) {
  const [on, setOn] = useState(saved)
  const [, startTransition] = useTransition()

  // the server is the source of truth after any revalidation
  useEffect(() => setOn(saved), [saved])

  return (
    <button
      type="button"
      className={`${className} ${on ? "ds-on" : ""}`}
      aria-label={on ? savedLabel : saveLabel}
      aria-pressed={on}
      onClick={() => {
        const next = !on
        setOn(next)
        startTransition(async () => {
          const res = await toggleWishlist(handle)
          setOn(res.saved)
        })
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20Z"
          fill={on ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
