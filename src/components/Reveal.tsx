"use client"

import { useEffect } from "react"

/**
 * Entrance motion for scroll-revealed content.
 *
 * History: this used GSAP's ScrollTrigger.batch, which sets `opacity: 0` and then waits for a
 * trigger computed from the document height at mount. When images or fonts changed that height,
 * the trigger never fired and whole card rails stayed invisible (a wishlist with two products
 * showed one and a half). Any effect that can leave content hidden is a bug, so the reveal is now
 * an IntersectionObserver: elements are hidden only after JS has confirmed it can observe them,
 * the observer reports already-visible targets immediately, and a guard timer restores anything
 * that is still hidden (e.g. a background tab that never composites).
 *
 * Motion stays transform/opacity only, and is skipped entirely for reduced-motion users.
 */
export function Reveal() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    const groups = Array.from(document.querySelectorAll("[data-reveal-group]"))
    const singles = Array.from(document.querySelectorAll("[data-reveal-single]"))
    const targets = [...groups.flatMap((g) => Array.from(g.querySelectorAll("[data-reveal]"))), ...singles]
    if (!targets.length || typeof IntersectionObserver === "undefined") return

    // stagger within each group, so a rail cascades instead of popping in as a block
    targets.forEach((el) => {
      const group = el.closest("[data-reveal-group]")
      const index = group ? Array.from(group.querySelectorAll("[data-reveal]")).indexOf(el) : 0
      ;(el as HTMLElement).style.setProperty("--reveal-delay", `${Math.min(index, 5) * 70}ms`)
      el.classList.add("ds-reveal-init")
    })

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add("ds-reveal-in")
          io.unobserve(entry.target)
        })
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
    )
    targets.forEach((el) => io.observe(el))

    // safety net: never leave content hidden, whatever the observer does
    const guard = window.setTimeout(() => {
      targets.forEach((el) => {
        if (!el.classList.contains("ds-reveal-in")) el.classList.add("ds-reveal-in")
      })
    }, 2500)

    return () => {
      window.clearTimeout(guard)
      io.disconnect()
    }
  }, [])

  return null
}
