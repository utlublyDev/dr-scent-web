"use client"

import { useEffect } from "react"

/**
 * Entrance motion: GSAP + ScrollTrigger, loaded only in the browser.
 *
 * Rules from the brief: transform/opacity only (60fps), 600ms hero / 80ms stagger on scroll, and
 * nothing at all when the visitor asked for reduced motion. If the GSAP chunk fails to load the
 * page still renders — the elements are never left invisible.
 */
export function Reveal() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    let ctx: { revert: () => void } | null = null
    let cancelled = false

    ;(async () => {
      try {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ])
        if (cancelled) return
        gsap.registerPlugin(ScrollTrigger)

        ctx = gsap.context(() => {
          // the hero is a pure-CSS animation (see dr-scent.css) so it can never be left hidden
          const batches = document.querySelectorAll("[data-reveal-group]")
          batches.forEach((group) => {
            const items = group.querySelectorAll("[data-reveal]")
            if (!items.length) return
            gsap.set(items, { opacity: 0, y: 18 })
            ScrollTrigger.batch(items, {
              start: "top 88%",
              once: true,
              onEnter: (els) =>
                gsap.to(els, {
                  opacity: 1,
                  y: 0,
                  duration: 0.55,
                  ease: "power2.out",
                  stagger: 0.08,
                  clearProps: "transform",
                }),
            })
          })

          const singles = document.querySelectorAll("[data-reveal-single]")
          singles.forEach((el) => {
            gsap.from(el, {
              opacity: 0,
              y: 22,
              duration: 0.6,
              ease: "power3.out",
              clearProps: "all",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            })
          })
        })
      } catch {
        /* no GSAP, no motion — content is visible by default */
      }
    })()

    return () => {
      cancelled = true
      ctx?.revert()
    }
  }, [])

  return null
}
