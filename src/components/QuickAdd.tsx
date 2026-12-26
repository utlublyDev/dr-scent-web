"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { quickAdd } from "@/lib/cart"
import { useCartUI } from "./cart-ui"

/**
 * Add-to-cart that keeps the shopper where they are: the line is created server-side, the header
 * badge and drawer refresh, and the cart slides in over the page instead of navigating away.
 */
export function QuickAdd({
  variantId,
  label,
  addingLabel,
  addedLabel,
  plan = "once",
  className = "ds-btn ds-btn-gold",
  title,
}: {
  variantId?: string | null
  label: string
  addingLabel: string
  addedLabel: string
  plan?: "once" | "monthly"
  className?: string
  title?: string
}) {
  const router = useRouter()
  const { open, pulse } = useCartUI()
  const [pending, startTransition] = useTransition()
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!variantId) {
    return (
      <button className={className} disabled>
        {label}
      </button>
    )
  }

  return (
    <button
      className={`${className} ${done ? "ds-added" : ""}`}
      disabled={pending}
      title={title}
      onClick={() =>
        startTransition(async () => {
          const res = await quickAdd(variantId, 1, plan)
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
      {pending ? addingLabel : done ? `✓ ${addedLabel}` : label}
      {error ? <span className="ds-sr-only">{error}</span> : null}
    </button>
  )
}
