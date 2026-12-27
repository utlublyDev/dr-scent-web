"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

/**
 * One category rail: heading and count on the leading edge, step controls and the category
 * link on the trailing edge, cards scrolling inside the page frame.
 *
 * The track hides its scrollbar (six of them stacked down the page read as noise), so the only
 * cues that there is more to the row are the sliced fifth card and these two buttons. They
 * disable at each end rather than disappearing, so the control pair never jumps position.
 * Direction comes from the track itself, so Arabic mirrors without any locale branching here.
 */
export function Rail({
  title,
  count,
  countLabel,
  href,
  viewAll,
  prevLabel,
  nextLabel,
  children,
}: {
  title: string
  count: number
  countLabel: string
  href: string
  viewAll: string
  prevLabel: string
  nextLabel: string
  children: React.ReactNode
}) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const sync = useCallback(() => {
    const el = track.current
    if (!el) return
    /* Math.abs covers both scrollLeft models: positive-to-negative (current Chrome/Safari RTL)
       and zero-to-max (older engines), so "start" is always the inline start of the row. */
    const max = el.scrollWidth - el.clientWidth
    const pos = Math.abs(el.scrollLeft)
    setEdges({ start: pos < 4, end: max <= 4 || pos >= max - 4 })
  }, [])

  useEffect(() => {
    sync()
    const el = track.current
    if (!el) return
    el.addEventListener("scroll", sync, { passive: true })
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", sync)
      ro.disconnect()
    }
  }, [sync])

  const step = (dir: 1 | -1) => {
    const el = track.current
    if (!el) return
    const card = el.querySelector<HTMLElement>(".ds-card")
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const amount = card ? card.offsetWidth + gap : el.clientWidth * 0.8
    const rtl = getComputedStyle(el).direction === "rtl"
    el.scrollBy({ left: dir * amount * (rtl ? -1 : 1), behavior: "smooth" })
  }

  return (
    <div className="ds-rail">
      <div className="ds-wrap ds-rail-head">
        <div>
          <h3>{title}</h3>
          <p>
            {count} {countLabel}
          </p>
        </div>
        <div className="ds-rail-tools">
          <div className="ds-rail-nav">
            <button
              type="button"
              className="ds-rail-step"
              aria-label={prevLabel}
              disabled={edges.start}
              onClick={() => step(-1)}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              className="ds-rail-step"
              aria-label={nextLabel}
              disabled={edges.end}
              onClick={() => step(1)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
          <Link className="ds-rail-all" href={href}>
            {viewAll} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div className="ds-rail-track" ref={track} data-reveal-group="" tabIndex={0} role="group" aria-label={title}>
        {children}
      </div>
    </div>
  )
}
