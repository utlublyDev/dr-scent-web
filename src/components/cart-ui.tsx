"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

/**
 * Cart chrome state: the drawer, the toast and the mobile tab bar all need to know whether the
 * cart is open. Keeping it in a client context means the drawer stays open across the server
 * refreshes that follow a quantity change.
 */
type Ctx = {
  open: () => void
  close: () => void
  isOpen: boolean
  pulse: () => void
  bump: number
}

const CartCtx = createContext<Ctx | null>(null)

export function useCartUI() {
  const ctx = useContext(CartCtx)
  if (!ctx) throw new Error("useCartUI must be used inside <CartProvider>")
  return ctx
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const [bump, setBump] = useState(0)

  const open = useCallback(() => setOpen(true), [])
  const close = useCallback(() => setOpen(false), [])
  const pulse = useCallback(() => setBump((b) => b + 1), [])

  // Escape closes; the drawer is a dialog, so the page behind must not scroll while it is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  const value = useMemo(() => ({ isOpen, open, close, pulse, bump }), [isOpen, open, close, pulse, bump])
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

/** Header cart affordance: badge count comes from the server, the drawer from context. */
export function CartButton({ count, label }: { count: number; label: string }) {
  const { open, bump } = useCartUI()
  return (
    <button className={`ds-cart-btn ${bump ? "ds-bump" : ""}`} onClick={open} aria-label={label} data-bump={bump}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6 8h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 8Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {count > 0 && <span className="ds-cart-count">{count}</span>}
    </button>
  )
}
