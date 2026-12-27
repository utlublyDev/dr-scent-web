"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { removeLineItem, submitCoupon, updateLineItem } from "@/lib/cart"
import { useCartUI } from "./cart-ui"

export type DrawerLine = {
  id: string
  handle: string
  title: string
  variant?: string | null
  qty: number
  unitPrice: number
  lineTotal: number
  art?: string | null
  photo?: string | null
  /** catalogue thumbnail — legible at 60-80px where a trimmed cutout would be a sliver */
  thumb?: string | null
  subscription?: string | null
}

/** Fallback free-delivery threshold per market; the live value comes from Medusa region metadata. */
const FREE_OVER: Record<string, number> = {
  aed: 250, sar: 250, qar: 250, kwd: 20, bhd: 25, omr: 25,
}

export function CartDrawer({
  lines,
  currency,
  freeOver,
  promoCode = null,
  discount = 0,
  copy,
}: {
  lines: DrawerLine[]
  currency: string
  /** Region metadata threshold passed by the layout (single source of truth). */
  freeOver?: number
  promoCode?: string | null
  discount?: number
  copy: {
    title: string
    empty: string
    emptySub: string
    browse: string
    subtotal: string
    checkout: string
    viewCart: string
    freeFrom: string
    freeEarned: string
    remove: string
    close: string
    qty: string
    units: string
    couponPlaceholder: string
    couponApply: string
    couponUpdate: string
    couponApplied: string
    couponRemove: string
    couponDiscount: string
    couponInvalid: string
  }
}) {
  const { isOpen, close } = useCartUI()
  const units = lines.reduce((s, l) => s + l.qty, 0)
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [busyLine, setBusyLine] = useState<string | null>(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isOpen) closeRef.current?.focus()
  }, [isOpen])

  const money = (n: number) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0)
  const threshold = freeOver && freeOver > 0 ? freeOver : (FREE_OVER[currency.toLowerCase()] ?? 250)
  const remaining = Math.max(0, threshold - subtotal)
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100))

  const applyCoupon = async (code: string) => {
    setCouponBusy(true)
    setCouponError(null)
    try {
      const res = await submitCoupon(code)
      if (!res.ok) {
        setCouponError(res.error === "invalid" ? copy.couponInvalid : (res.error ?? copy.couponInvalid))
      } else {
        router.refresh()
      }
    } catch {
      setCouponError(copy.couponInvalid)
    } finally {
      setCouponBusy(false)
    }
  }

  const qty = (line: DrawerLine, next: number) => {
    setBusyLine(line.id)
    startTransition(async () => {
      await updateLineItem(line.id, next)
      router.refresh()
      setBusyLine(null)
    })
  }

  const drop = (line: DrawerLine) => {
    setBusyLine(line.id)
    startTransition(async () => {
      await removeLineItem(line.id)
      router.refresh()
      setBusyLine(null)
    })
  }

  return (
    <>
      <div className={`ds-scrim ${isOpen ? "ds-open" : ""}`} onClick={close} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={`ds-drawer ${isOpen ? "ds-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="ds-drawer-head">
          <h3>
            {copy.title}{" "}
            {/* units, not "2 lines · 6 items": one number is what a shopper can act on */}
            <span className="ds-drawer-count">{lines.length ? `(${units} ${copy.units})` : ""}</span>
          </h3>
          <button ref={closeRef} className="ds-drawer-close" onClick={close} aria-label={copy.close}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="ds-drawer-body">
            <div className="ds-empty">
              <div className="ds-big" aria-hidden="true">
                ✧
              </div>
              <h4>{copy.empty}</h4>
              <p>{copy.emptySub}</p>
              <Link className="ds-btn ds-btn-gold" href="/shop" onClick={close}>
                {copy.browse}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="ds-drawer-body">
              <div className="ds-ship-block">
                <div className="ds-ship-copy">
                  {remaining > 0 ? (
                    <span>
                      <b>{money(remaining)}</b> {copy.freeFrom}
                    </span>
                  ) : (
                    <span className="ds-ship-earned">✓ {copy.freeEarned}</span>
                  )}
                </div>
                <div className="ds-ship-progress">
                  <i style={{ width: `${pct}%` }} />
                </div>
              </div>

              {lines.map((line) => (
                <article className={`ds-cart-item ${busyLine === line.id ? "ds-busy" : ""}`} key={line.id}>
                  <Link className="ds-art" href={`/product/${line.handle}`} onClick={close}>
                    {line.thumb || line.art || line.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={(line.thumb ?? line.art ?? line.photo) as string}
                        alt={line.title}
                        className={line.thumb ? "ds-thumb-img" : line.art ? "ds-art-img" : "ds-art-photo"}
                      />
                    ) : null}
                  </Link>
                  <div className="ds-cart-item-main">
                    <b>
                      <Link href={`/product/${line.handle}`} onClick={close}>
                        {line.title}
                      </Link>
                    </b>
                    <small>{line.variant ?? ""}</small>
                    {line.subscription === "monthly" && <span className="ds-badge ds-badge-gold">Subscribe &amp; Save 15%</span>}
                    <div className="ds-row">
                      <div className="ds-mini-qty">
                        <button onClick={() => qty(line, line.qty - 1)} aria-label={`${copy.qty} −`} disabled={pending}>
                          −
                        </button>
                        <b>{line.qty}</b>
                        <button onClick={() => qty(line, line.qty + 1)} aria-label={`${copy.qty} +`} disabled={pending}>
                          +
                        </button>
                      </div>
                      <b className="ds-line-total">{money(line.lineTotal)}</b>
                      <button className="ds-remove" onClick={() => drop(line)} disabled={pending}>
                        {copy.remove}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="ds-drawer-foot">
              {/* Phase 15: the discount code lives in the drawer too, validated by Medusa promotions. */}
              <form
                className="ds-coupon ds-drawer-coupon"
                onSubmit={(event) => {
                  event.preventDefault()
                  const fd = new FormData(event.currentTarget)
                  void applyCoupon(String(fd.get("code") ?? ""))
                }}
              >
                <input
                  className="ds-input"
                  name="code"
                  // keyed on the applied code so Remove clears the box (same trick as the cart page)
                  key={promoCode ?? "empty"}
                  defaultValue={promoCode ?? ""}
                  placeholder={copy.couponPlaceholder}
                  aria-label={copy.couponPlaceholder}
                  autoComplete="off"
                />
                <button className="ds-coupon-btn" type="submit" disabled={couponBusy}>
                  {promoCode ? copy.couponUpdate : copy.couponApply}
                </button>
              </form>
              {couponError && (
                <p className="ds-coupon-error" role="alert">
                  {couponError}
                </p>
              )}
              {promoCode && (
                <div className="ds-coupon-state">
                  <span className="ds-save">
                    ✓ {copy.couponApplied}: {promoCode}
                  </span>
                  <button
                    className="ds-link-btn"
                    type="button"
                    onClick={() => {
                      setCouponBusy(true)
                      void submitCoupon("").then(() => {
                        setCouponBusy(false)
                        router.refresh()
                      })
                    }}
                  >
                    {copy.couponRemove}
                  </button>
                </div>
              )}
              <div className="ds-summary-row">
                <span>{copy.subtotal}</span>
                <b>{money(subtotal)}</b>
              </div>
              {discount > 0 && (
                <div className="ds-summary-row">
                  <span>{copy.couponDiscount}</span>
                  <b className="ds-save">−{money(discount)}</b>
                </div>
              )}
              <Link className="ds-btn ds-btn-gold ds-btn-block" href="/cart" onClick={close}>
                {copy.checkout}
              </Link>
              <Link className="ds-link-btn ds-drawer-more" href="/cart" onClick={close}>
                {copy.viewCart}
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
