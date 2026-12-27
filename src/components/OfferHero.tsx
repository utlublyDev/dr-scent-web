"use client"

import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import type { HeroOffer } from "@/lib/hero-offers"

/**
 * Offer hero — a white text panel on the left third, a full-bleed photograph on the right two
 * thirds, five offers that wipe into each other.
 *
 * The slides are animated with GSAP by touching the DOM directly (classList + gsap.set), the way
 * the design file does it: React owns the copy and the segment states, GSAP owns the film. Mixing
 * the two — animating React-rendered styles — is what makes this kind of carousel jitter.
 *
 * Rotation runs on a 4s clock that matches the fill of the active segment. It pauses while the
 * pointer is over the text panel, while focus is inside the hero, and while the tab is hidden;
 * when it resumes it keeps the time it had left, so a hover never costs the user a slide. Under
 * `prefers-reduced-motion` every transition is replaced by an instant swap.
 */

const AUTOPLAY_MS = 4000

export function OfferHero({
  offers,
  label,
  prevLabel,
  nextLabel,
  rtl = false,
}: {
  offers: HeroOffer[]
  label: string
  prevLabel: string
  nextLabel: string
  /** Arabic-Indic digits for the slide counter, matching the rest of the Arabic UI */
  rtl?: boolean
}) {
  const rootRef = useRef<HTMLElement | null>(null)
  const slideRefs = useRef<(HTMLDivElement | null)[]>([])
  const copyRef = useRef<HTMLDivElement | null>(null)
  const captionRef = useRef<HTMLDivElement | null>(null)
  const gsapRef = useRef<typeof import("gsap").gsap | null>(null)
  const reducedRef = useRef(false)

  const [textIdx, setTextIdx] = useState(0)
  const [paused, setPaused] = useState(false)

  const activeRef = useRef(0)
  const busyRef = useRef(false)
  const reasons = useRef<Record<string, boolean>>({})
  const clockStart = useRef(0)
  const clockLeft = useRef(AUTOPLAY_MS)
  const clockTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clockRunning = useRef(false)
  const goRef = useRef<(i: number, dir?: 1 | -1) => void>(() => {})

  const offer = offers[textIdx]

  /** Two-digit slide counter, in the visitor's own numerals. */
  const pad = (n: number) =>
    rtl
      ? new Intl.NumberFormat("ar-AE-u-nu-arab", { minimumIntegerDigits: 2, useGrouping: false }).format(n)
      : String(n).padStart(2, "0")

  /* ---- autoplay clock ------------------------------------------------------ */

  const stopClock = useCallback(() => {
    if (clockTimer.current) clearTimeout(clockTimer.current)
    clockTimer.current = null
    clockRunning.current = false
  }, [])

  const runClock = useCallback(() => {
    stopClock()
    clockStart.current = Date.now()
    clockRunning.current = true
    clockTimer.current = setTimeout(() => {
      stopClock()
      clockLeft.current = AUTOPLAY_MS
      goRef.current((activeRef.current + 1) % offers.length, 1)
    }, clockLeft.current)
  }, [offers.length, stopClock])

  const setPausedFor = useCallback(
    (reason: string, on: boolean) => {
      reasons.current[reason] = on
      const should = Object.keys(reasons.current).some((k) => reasons.current[k])
      setPaused(should)
      if (should) {
        if (clockRunning.current) {
          clockLeft.current = Math.max(0, clockLeft.current - (Date.now() - clockStart.current))
          stopClock()
        }
      } else if (!busyRef.current) {
        runClock()
      }
    },
    [runClock, stopClock],
  )

  /* ---- slide change -------------------------------------------------------- */

  const go = useCallback(
    (i: number, dir?: 1 | -1) => {
      const prev = activeRef.current
      if (i === prev) {
        clockLeft.current = AUTOPLAY_MS
        if (!paused) runClock()
        return
      }
      if (busyRef.current) return

      const gsap = gsapRef.current
      const incoming = slideRefs.current[i]
      const outgoing = slideRefs.current[prev]
      const step = dir ?? (i > prev ? 1 : -1)

      activeRef.current = i
      stopClock()

      if (!gsap || reducedRef.current || !incoming || !outgoing) {
        if (outgoing) {
          outgoing.style.opacity = "0"
          outgoing.style.zIndex = "1"
        }
        if (incoming) {
          incoming.style.opacity = "1"
          incoming.style.zIndex = "2"
        }
        setTextIdx(i)
        clockLeft.current = AUTOPLAY_MS
        if (!paused) runClock()
        return
      }

      busyRef.current = true
      gsap.set(incoming, { zIndex: 3, opacity: 1 })
      gsap.set(outgoing, { zIndex: 2, opacity: 1 })

      const rtl = getComputedStyle(incoming).direction === "rtl"
      const fromRight = rtl ? step < 0 : step > 0
      const copyEls = copyRef.current ? Array.from(copyRef.current.children) : []

      const tl = gsap.timeline({
        onComplete: () => {
          busyRef.current = false
          gsap.set(outgoing, { opacity: 0, zIndex: 1, clipPath: "none", scale: 1 })
          gsap.set(incoming, { zIndex: 2, clipPath: "none", scale: 1 })
          clockLeft.current = AUTOPLAY_MS
          if (!paused) runClock()
        },
      })

      tl.fromTo(
        incoming,
        { clipPath: `inset(0% ${fromRight ? "0% 0% 100%" : "100% 0% 0%"})` },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.05, ease: "power4.inOut" },
        0,
      )
        .to(copyEls, { y: -18, opacity: 0, duration: 0.34, stagger: 0.045, ease: "power2.in" }, 0)
        .to(captionRef.current, { y: 16, opacity: 0, duration: 0.32, ease: "power2.in" }, 0)
        .add(() => setTextIdx(i), 0.42)
        .fromTo(
          copyEls,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.68, stagger: 0.07, ease: "power3.out" },
          0.46,
        )
        .fromTo(captionRef.current, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, ease: "power3.out" }, 0.62)

      /* if the tab is backgrounded mid-wipe, timelines can stall — make sure the swap lands */
      setTimeout(() => {
        if (busyRef.current) tl.progress(1)
      }, 2200)
    },
    [paused, runClock, stopClock],
  )

  useEffect(() => {
    goRef.current = go
  }, [go])

  /* ---- mount: gsap, intro, clock, gestures --------------------------------- */

  useEffect(() => {
    reducedRef.current = matchMedia("(prefers-reduced-motion: reduce)").matches
    let killed = false
    /* The hero fills what is left of the first screen. The height of whatever sits above it
       (announcement bar + header) is measured rather than assumed, so a breakpoint that changes
       the header cannot leave the hero a few pixels short of the fold. */
    const measure = () => {
      const el = rootRef.current
      if (!el) return
      const top = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY))
      document.documentElement.style.setProperty("--ds-hero-top", `${top}px`)
    }
    measure()
    window.addEventListener("resize", measure)

    import("gsap").then(({ gsap }) => {
      if (killed) return
      gsapRef.current = gsap
      const first = slideRefs.current[0]
      if (reducedRef.current || !first) {
        // reduced motion: no autoplay at all — the shopper drives the carousel with the arrows
        if (!reducedRef.current) runClock()
        return
      }
      gsap.set(first, { zIndex: 2 })
      const copyEls = copyRef.current ? Array.from(copyRef.current.children) : []
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      })
      tl.fromTo(
        first,
        { clipPath: "inset(0% 0% 0% 100%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power4.inOut" },
        0,
      )
        .from(copyEls, { y: 30, opacity: 0, duration: 0.75, stagger: 0.09 }, 0.35)
        .from(".ds-oh-controls", { y: 18, opacity: 0, duration: 0.6 }, 0.9)
        .from(captionRef.current, { y: 28, opacity: 0, duration: 0.7 }, 0.8)
      setTimeout(() => {
        if (tl.progress() < 1) tl.progress(1)
      }, 2600)
      runClock()
    })
    const onVis = () => setPausedFor("hidden", document.hidden)
    document.addEventListener("visibilitychange", onVis)

    return () => {
      killed = true
      stopClock()
      window.removeEventListener("resize", measure)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [runClock, setPausedFor, stopClock])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onFocusIn = () => setPausedFor("focus", true)
    const onFocusOut = (e: FocusEvent) => {
      if (!el.contains(e.relatedTarget as Node | null)) setPausedFor("focus", false)
    }
    el.addEventListener("focusin", onFocusIn)
    el.addEventListener("focusout", onFocusOut)
    return () => {
      el.removeEventListener("focusin", onFocusIn)
      el.removeEventListener("focusout", onFocusOut)
    }
  }, [setPausedFor])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let startX: number | null = null
    const onStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX
      setPausedFor("touch", true)
    }
    const onEnd = (e: TouchEvent) => {
      if (startX === null) {
        setPausedFor("touch", false)
        return
      }
      const dx = e.changedTouches[0].clientX - startX
      startX = null
      if (Math.abs(dx) > 48) go((activeRef.current + (dx < 0 ? 1 : -1) + offers.length) % offers.length, dx < 0 ? 1 : -1)
      setPausedFor("touch", false)
    }
    const onCancel = () => {
      startX = null
      setPausedFor("touch", false)
    }
    el.addEventListener("touchstart", onStart, { passive: true })
    el.addEventListener("touchend", onEnd, { passive: true })
    el.addEventListener("touchcancel", onCancel, { passive: true })
    return () => {
      el.removeEventListener("touchstart", onStart)
      el.removeEventListener("touchend", onEnd)
      el.removeEventListener("touchcancel", onCancel)
    }
  }, [go, offers.length, setPausedFor])

  return (
    <section
      className="ds-oh"
      id="top"
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      data-paused={paused ? "true" : "false"}
      /* The clock stops for any pointer over the hero — the whole slide, not just the copy panel,
         so a shopper reaching for the arrows or reading the photograph is never interrupted. */
      onMouseEnter={() => setPausedFor("hover", true)}
      onMouseLeave={() => setPausedFor("hover", false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go((activeRef.current + 1) % offers.length, 1)
        if (e.key === "ArrowLeft") go((activeRef.current - 1 + offers.length) % offers.length, -1)
      }}
    >
      <div className="ds-oh-panel">
        <div className="ds-oh-copy" ref={copyRef}>
          <p className="ds-oh-no">
            {/* isolated so the pair reads 03 — 05 in Arabic too, instead of flipping to 05 — 03 */}
            <span dir="ltr">{pad(textIdx + 1)} — {pad(offers.length)}</span>
          </p>
          <h1>{offer.title}</h1>
          <p className="ds-oh-sub">{offer.sub}</p>
          <div>
            <Link className="ds-oh-cta" href={offer.href}>
              {offer.cta}
            </Link>
          </div>
        </div>

        <div className="ds-oh-controls">
          <div className="ds-oh-segs" role="group" aria-label={label}>
            {offers.map((o, i) => (
              <button
                key={o.key}
                type="button"
                className="ds-oh-seg"
                aria-current={i === textIdx ? "true" : undefined}
                aria-label={o.title}
                onClick={() => go(i)}
              >
                <i>
                  <b />
                </i>
              </button>
            ))}
          </div>
          <div className="ds-oh-arrows">
            <button
              type="button"
              className="ds-oh-arrow"
              aria-label={prevLabel}
              onClick={() => go((activeRef.current - 1 + offers.length) % offers.length, -1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="ds-oh-arrow"
              aria-label={nextLabel}
              onClick={() => go((activeRef.current + 1) % offers.length, 1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="ds-oh-visual">
        {offers.map((o, i) => (
          <div
            key={o.key}
            ref={(el) => {
              slideRefs.current[i] = el
            }}
            className="ds-oh-slide"
          >
            <Image
              src={o.img}
              alt={i === textIdx ? o.alt : ""}
              fill
              sizes="(max-width: 860px) 100vw, 67vw"
              priority={i === 0}
              style={{ objectPosition: o.pos }}
            />
          </div>
        ))}
        <div className="ds-oh-shade" aria-hidden="true" />
        <div className="ds-oh-caption" ref={captionRef}>
          <div className="ds-oh-cap-big">{offer.big}</div>
          <div className="ds-oh-cap-small">{offer.small}</div>
        </div>
      </div>
    </section>
  )
}
