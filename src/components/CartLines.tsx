"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { removeLineItem, updateLineItem } from "@/lib/cart"
import type { DrawerLine } from "./CartDrawer"

/** Cart page line items: same server actions as the drawer, so both stay in step. */
export function CartLines({
  lines,
  currency,
  copy,
}: {
  lines: DrawerLine[]
  currency: string
  copy: { qty: string; remove: string; each: string; subscribe: string }
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [busy, setBusy] = useState<string | null>(null)

  const money = (n: number) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)

  const setQty = (line: DrawerLine, next: number) => {
    setBusy(line.id)
    startTransition(async () => {
      await updateLineItem(line.id, next)
      router.refresh()
      setBusy(null)
    })
  }

  const drop = (line: DrawerLine) => {
    setBusy(line.id)
    startTransition(async () => {
      await removeLineItem(line.id)
      router.refresh()
      setBusy(null)
    })
  }

  return (
    <div className="ds-cart-lines">
      {lines.map((line) => (
        <article className={`ds-line ${busy === line.id ? "ds-busy" : ""}`} key={line.id}>
          <Link className="ds-line-art" href={`/product/${line.handle}`}>
            {line.thumb || line.art || line.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={(line.thumb ?? line.art ?? line.photo) as string}
                alt={line.title}
                className={line.thumb ? "ds-thumb-img" : line.art ? "ds-art-img" : "ds-art-photo"}
              />
            ) : null}
          </Link>

          <div className="ds-line-main">
            <h3>
              <Link href={`/product/${line.handle}`}>{line.title}</Link>
            </h3>
            <small>{line.variant ?? ""}</small>
            {line.subscription === "monthly" && (
              <span className="ds-badge ds-badge-gold">{copy.subscribe}</span>
            )}
            <div className="ds-line-controls">
              <div className="ds-mini-qty">
                <button onClick={() => setQty(line, line.qty - 1)} disabled={pending} aria-label={`${copy.qty} −`}>
                  −
                </button>
                <b>{line.qty}</b>
                <button onClick={() => setQty(line, line.qty + 1)} disabled={pending} aria-label={`${copy.qty} +`}>
                  +
                </button>
              </div>
              <button className="ds-remove" onClick={() => drop(line)} disabled={pending}>
                {copy.remove}
              </button>
            </div>
          </div>

          <div className="ds-line-price">
            {money(line.lineTotal)}
            {line.qty > 1 && (
              <small>
                {money(line.unitPrice)} {copy.each}
              </small>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}
