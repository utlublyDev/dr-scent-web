/* Skeleton placeholders for route transitions.
 *
 * Next renders the nearest `loading.tsx` the instant a navigation starts, so these stand in for
 * the server-rendered page while the catalogue and Medusa calls resolve. Blocks are flat fills
 * that breathe on opacity — no gradients anywhere on this site, and a shimmer sweep is a gradient.
 * Every block is decorative: the wrapper carries `role="status"` and one visually-hidden label.
 */

import type { CSSProperties } from "react"

export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span className={`ds-skel ${className}`.trim()} style={style} aria-hidden="true" />
}

/** A run of text lines — the last one short, the way real copy ends. */
export function SkeletonLines({ lines = 3, width = "100%" }: { lines?: number; width?: string }) {
  return (
    <span className="ds-skel-lines" style={{ maxInlineSize: width }} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <span
          key={i}
          className="ds-skel ds-skel-line"
          style={i === lines - 1 ? { inlineSize: "62%" } : undefined}
        />
      ))}
    </span>
  )
}

/** One product-card placeholder: artwork plate, title, meta, price, CTA. */
export function SkeletonCard() {
  return (
    <div className="ds-skel-card" aria-hidden="true">
      <span className="ds-skel ds-skel-art" />
      <div className="ds-skel-body">
        <span className="ds-skel ds-skel-line" style={{ inlineSize: "42%", blockSize: 10 }} />
        <span className="ds-skel ds-skel-line" style={{ inlineSize: "88%", blockSize: 16 }} />
        <span className="ds-skel ds-skel-line" style={{ inlineSize: "54%", blockSize: 16 }} />
        <span className="ds-skel ds-skel-line" style={{ inlineSize: "34%", blockSize: 12 }} />
        <span className="ds-skel ds-skel-pill" />
      </div>
    </div>
  )
}

export function SkeletonGrid({ cards = 8 }: { cards?: number }) {
  return (
    <div className="ds-skel-grid" aria-hidden="true">
      {Array.from({ length: cards }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}

/** Page heading stand-in: the big display line plus a short meta line. */
export function SkeletonHead({ wide = "52%" }: { wide?: string }) {
  return (
    <div className="ds-skel-head" aria-hidden="true">
      <span className="ds-skel ds-skel-line" style={{ inlineSize: wide, blockSize: 44 }} />
      <span className="ds-skel ds-skel-line" style={{ inlineSize: "22%", blockSize: 12 }} />
    </div>
  )
}
