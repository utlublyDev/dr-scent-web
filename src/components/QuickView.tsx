"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { QuickAdd } from "./QuickAdd"
import { ProductStage } from "./ProductStage"

type QV = {
  handle: string
  title: string
  description: string | null
  category: string | null
  image: string | null
  priceLabel: string
  originalLabel: string | null
  tabbyLabel: string | null
  variants: { id: string; title: string; sku: string | null; amount: number | null }[]
  options: { title: string; value: string }[]
  sku: string | null
  rating: { count: number; average: number }
  stock: { locations: { name: string; available: number; pickup: boolean }[]; total: number }
}

/**
 * Quick view: one click on the card opens the product's own record — image, real price, format,
 * stock by location and the live review summary — without leaving the catalogue. The data comes
 * from /api/quick-view/[handle], which reads Medusa server-side; nothing is duplicated here.
 */
export function QuickViewButton({
  handle,
  label,
  copy,
}: {
  handle: string
  label: string
  copy: {
    title: string
    details: string
    add: string
    adding: string
    added: string
    stock: string
    outOfStock: string
    inStock: string
    format: string
    sku: string
    close: string
    reviews: string
    /** the "no reviews yet" line — not to be confused with the fetch-error line */
    reviewsNone: string
    error: string
  }
}) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const [data, setData] = useState<QV | null>(null)
  const [failed, setFailed] = useState(false)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panel.current?.focus()
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open || data) return
    let alive = true
    fetch(`/api/quick-view/${handle}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: QV) => alive && setData(j))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [open, data, handle])

  const variant = data?.variants?.[0]

  return (
    <>
      <button
        type="button"
        className="ds-qv-btn"
        onClick={() => setOpen(true)}
        aria-label={`${copy.title} — ${label}`}
        title={copy.title}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M2.2 12s3.6-6.4 9.8-6.4S21.8 12 21.8 12s-3.6 6.4-9.8 6.4S2.2 12 2.2 12Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      {open && mounted &&
        createPortal(
        <div className="ds-qv-backdrop" onClick={() => setOpen(false)}>
          <div
            className="ds-qv"
            role="dialog"
            aria-modal="true"
            aria-label={data?.title ?? copy.title}
            tabIndex={-1}
            ref={panel}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="ds-qv-close" onClick={() => setOpen(false)} aria-label={copy.close}>
              ✕
            </button>

            {failed && <p className="ds-muted" style={{ padding: 24 }}>{copy.error}</p>}

            {!data && !failed && (
              <div className="ds-qv-grid">
                <span className="ds-skel ds-qv-skel-art" />
                <div className="ds-qv-copy">
                  <span className="ds-skel" style={{ blockSize: 26, inlineSize: "78%" }} />
                  <span className="ds-skel" style={{ blockSize: 14, inlineSize: "40%" }} />
                  <span className="ds-skel" style={{ blockSize: 34, inlineSize: "36%" }} />
                  <span className="ds-skel" style={{ blockSize: 48, inlineSize: "100%", borderRadius: 999 }} />
                </div>
              </div>
            )}

            {data && (
              <div className="ds-qv-grid">
                <div className="ds-qv-art">
                  <ProductStage handle={data.handle} fallback={data.image} alt={data.title} />
                </div>

                <div className="ds-qv-copy">
                  {data.category && <p className="ds-qv-cat">{data.category}</p>}
                  <h3 className="ds-qv-title">{data.title}</h3>

                  <div className="ds-qv-price">
                    <span className="ds-price">{data.priceLabel}</span>
                    {data.originalLabel && <span className="ds-price-old">{data.originalLabel}</span>}
                  </div>
                  {data.tabbyLabel && <p className="ds-sub-note">{data.tabbyLabel} · Tabby · Tamara</p>}

                  {data.rating.count > 0 ? (
                    <p className="ds-qv-rating">
                      <span className="ds-stars">
                        {"★".repeat(Math.round(data.rating.average))}
                        <span className="ds-dim">{"★".repeat(5 - Math.round(data.rating.average))}</span>
                      </span>
                      {data.rating.average.toFixed(1)} · {data.rating.count} {copy.reviews}
                    </p>
                  ) : (
                    <p className="ds-muted ds-qv-rating">{copy.reviewsNone}</p>
                  )}

                  {data.description && (
                    <p className="ds-qv-desc">{data.description.replace(/<[^>]+>/g, " ").slice(0, 260)}</p>
                  )}

                  <dl className="ds-qv-meta">
                    {data.options.map((o) => (
                      <div key={o.title}>
                        <dt>{o.title}</dt>
                        <dd>{o.value}</dd>
                      </div>
                    ))}
                    {data.sku && (
                      <div>
                        <dt>{copy.sku}</dt>
                        <dd>{data.sku}</dd>
                      </div>
                    )}
                    <div>
                      <dt>{copy.stock}</dt>
                      <dd>
                        {data.stock.total > 0
                          ? `${data.stock.total} ${copy.inStock}`
                          : copy.outOfStock}
                      </dd>
                    </div>
                  </dl>

                  {data.stock.locations.length > 0 && (
                    <ul className="ds-qv-locs">
                      {data.stock.locations.slice(0, 3).map((l) => (
                        <li key={l.name}>
                          <span>{l.name}</span>
                          <b className={l.available > 0 ? "ds-g" : "ds-r"}>
                            {l.available > 0 ? `${l.available} ${copy.inStock}` : copy.outOfStock}
                          </b>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="ds-qv-actions">
                    <QuickAdd
                      variantId={variant?.id}
                      label={copy.add}
                      addingLabel={copy.adding}
                      addedLabel={copy.added}
                      className="ds-btn ds-btn-gold"
                    />
                    <Link className="ds-btn ds-btn-ghost" href={`/product/${data.handle}`}>
                      {copy.details} →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
