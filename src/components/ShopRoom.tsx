"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react"
import { quickAdd } from "@/lib/cart"
import { useCartUI } from "./cart-ui"

/**
 * Shop the room — a photograph per room, a gold hotspot on each product, and the product's real
 * record in the card that opens.
 *
 * The mechanic is the design file's: four tabs that rotate every 7 seconds, hotspots on the
 * photograph, a card that follows the dot, a strip of the room's products and a "whole room"
 * button. Everything the shopper reads or clicks is live catalogue data — the card's price is
 * the calculated price for the active region, and both add buttons create real cart lines.
 *
 * Three implementation notes that matter:
 *   · The scene is taller than the stage at narrow widths, so it pans to the opened hotspot;
 *     the same drag that pans it becomes a room swipe when there is nothing to pan.
 *   · The card is placed in JS because its side of the dot depends on the dot's position and
 *     on the card's measured height; CSS alone cannot clamp that.
 *   · Autoplay stops the moment a card is open: rotating the room under an open card would
 *     swap the product out from under the shopper's finger.
 */

export type RoomProduct = {
  id: string
  handle: string
  title: string
  tag: string
  price: string
  image: string | null
  variantId: string | null
  /** transparent cut-out of the product, drawn standing in the room photograph */
  cut: string | null
  /** the cut-out's height ÷ width, so it keeps its real proportions in the scene */
  ratio: number | null
  /** Where the device stands, in % of the 16:9 scene box: x, y = base point, h = height */
  x: number
  y: number
  h: number
}

export type ShopRoomData = {
  key: string
  img: string
  name: string
  sub: string
  products: RoomProduct[]
  total: string
}

export type ShopRoomLabels = {
  title: string
  sub: string
  hint: string
  prev: string
  next: string
  close: string
  inRoom: string
  inRoomSub: string
  bundle: string
  bundleBusy: string
  view: string
  add: string
  adding: string
  added: string
  toast: string
  toastBundle: string
  productsN: string
  productOne: string
  total: string
  error: string
}

const ROTATE_MS = 7000

export function ShopRoom({
  rooms,
  labels,
  rtl = false,
}: {
  rooms: ShopRoomData[]
  labels: ShopRoomLabels
  rtl?: boolean
}) {
  const router = useRouter()
  const { open: openCart, pulse } = useCartUI()
  const [room, setRoom] = useState(0)
  const [spot, setSpot] = useState<number | null>(null)
  const [pan, setPan] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const [pending, startAdd] = useTransition()

  const rootRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<HTMLDivElement | null>(null)
  const cardRef = useRef<HTMLElement | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null)

  const current = rooms[room]

  const flash = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  /* ---- room changes -------------------------------------------------------- */

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = null
  }, [])

  const goRoom = useCallback(
    (next: number) => {
      cancelClose()
      setSpot(null)
      setRoom(((next % rooms.length) + rooms.length) % rooms.length)
    },
    [cancelClose, rooms.length],
  )

  const closeCard = useCallback(() => {
    cancelClose()
    setSpot(null)
  }, [cancelClose])

  const scheduleClose = useCallback(() => {
    cancelClose()
    closeTimer.current = setTimeout(() => setSpot(null), 350)
  }, [cancelClose])

  /* ---- autoplay: the 7s clock behind the tab's progress bar ----------------- */

  useEffect(() => {
    if (spot !== null || pending) return
    const id = setTimeout(() => goRoom(room + 1), ROTATE_MS)
    return () => clearTimeout(id)
  }, [room, spot, pending, goRoom])

  /* ---- panning ------------------------------------------------------------ */

  const panTo = useCallback(
    (spotIndex: number | null) => {
      const stage = stageRef.current
      const scene = sceneRef.current
      if (!stage || !scene) return
      const overflow = scene.clientWidth - stage.clientWidth
      if (overflow <= 4) {
        setPan(0)
        return
      }
      const items = rooms[room].products
      const center =
        spotIndex === null
          ? ((Math.min(...items.map((s) => s.x)) + Math.max(...items.map((s) => s.x))) / 2 / 100) *
            scene.clientWidth
          : (items[spotIndex].x / 100) * scene.clientWidth
      setPan(-Math.max(0, Math.min(overflow, center - stage.clientWidth / 2)))
    },
    [room, rooms],
  )

  useLayoutEffect(() => {
    panTo(spot)
  }, [panTo, spot])

  useEffect(() => {
    const onResize = () => panTo(spot)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [panTo, spot])

  /* ---- the card follows its dot ------------------------------------------- */

  /* The card is placed by writing its position straight onto the node: it depends on the dot's
     side and on the card's own measured height, so CSS alone cannot clamp it, and routing that
     through state would re-render the whole section mid-interaction. */
  useLayoutEffect(() => {
    if (spot === null) return
    const place = () => {
      const stage = stageRef.current
      const card = cardRef.current
      if (!stage || !card) return
      if (window.innerWidth <= 760) {
        card.style.left = ""
        card.style.top = ""
        card.style.right = ""
        card.style.bottom = ""
        return
      }
      const W = stage.clientWidth
      const H = stage.clientHeight
      const cw = card.offsetWidth
      const ch = card.offsetHeight
      const s = rooms[room].products[spot]
      const x = (s.x / 100) * W
      const y = (s.y / 100) * H
      let left = x + 30
      if (left + cw > W - 14) left = x - cw - 30
      left = Math.max(14, Math.min(left, W - cw - 14))
      const top = Math.max(14, Math.min(y - ch * 0.62, H - ch - 14))
      card.style.left = `${Math.round(left)}px`
      card.style.top = `${Math.round(top)}px`
      card.style.right = "auto"
      card.style.bottom = "auto"
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [spot, room, rooms])

  /* ---- add to cart -------------------------------------------------------- */

  const addOne = (p: RoomProduct) => {
    if (!p.variantId || pending) return
    startAdd(async () => {
      const res = await quickAdd(p.variantId as string, 1)
      if (!res.ok) {
        flash(res.error ?? labels.error)
        return
      }
      setAdded(p.id)
      pulse()
      flash(`${p.title} — ${labels.toast}`)
      router.refresh()
      setTimeout(() => setAdded(null), 1600)
    })
  }

  const addRoom = () => {
    if (pending) return
    startAdd(async () => {
      let ok = 0
      for (const p of current.products) {
        if (!p.variantId) continue
        const res = await quickAdd(p.variantId, 1)
        if (res.ok) ok += 1
      }
      if (!ok) {
        flash(labels.error)
        return
      }
      pulse()
      openCart()
      flash(labels.toastBundle)
      router.refresh()
    })
  }

  /* ---- gestures ----------------------------------------------------------- */

  const onPointerDown = (e: React.PointerEvent) => {
    const el = e.target as HTMLElement
    if (el.closest(".ds-sr-card, .ds-sr-dot, .ds-sr-nav")) {
      drag.current = null
      return
    }
    drag.current = { x: e.clientX, pan, moved: false }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    const stage = stageRef.current
    const scene = sceneRef.current
    if (!d || !stage || !scene) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 8) d.moved = true
    const overflow = scene.clientWidth - stage.clientWidth
    if (overflow > 4 && d.moved) {
      setDragging(true)
      setPan(Math.max(-overflow, Math.min(0, d.pan + dx)))
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    const stage = stageRef.current
    const scene = sceneRef.current
    drag.current = null
    setDragging(false)
    if (!d || !stage || !scene) return
    const overflow = scene.clientWidth - stage.clientWidth
    if (!d.moved) return
    if (overflow <= 4 && Math.abs(e.clientX - d.x) > 70) {
      const dir = e.clientX < d.x ? 1 : -1
      goRoom(room + (rtl ? -dir : dir))
    }
  }

  /* ---- keyboard ----------------------------------------------------------- */

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && spot !== null) {
      closeCard()
      return
    }
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    const forward = e.key === "ArrowRight" ? !rtl : rtl
    goRoom(room + (forward ? 1 : -1))
  }

  /* ---- close on outside press --------------------------------------------- */

  useEffect(() => {
    if (spot === null) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (!t.closest(".ds-sr-card, .ds-sr-dot, .ds-sr-mini")) closeCard()
    }
    const id = setTimeout(() => document.addEventListener("pointerdown", onDown), 0)
    return () => {
      clearTimeout(id)
      document.removeEventListener("pointerdown", onDown)
    }
  }, [spot, closeCard])

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current)
      if (toastTimer.current) clearTimeout(toastTimer.current)
    },
    [],
  )

  const activeProduct = spot !== null ? current.products[spot] : null

  return (
    <section
      className="ds-sr ds-section ds-section-tight"
      id="shop-the-room"
      ref={rootRef}
      data-paused={spot !== null ? "true" : "false"}
      onKeyDown={onKeyDown}
    >
      <div className="ds-wrap">
        <div className="ds-sec-head" data-reveal-single="">
          <div>
            <h2>{labels.title}</h2>
            <p>{labels.sub}</p>
          </div>
        </div>

        <div className="ds-sr-tabs" role="tablist" aria-label={labels.title}>
          {rooms.map((r, i) => (
            <button
              key={r.key}
              type="button"
              role="tab"
              aria-selected={i === room}
              className={`ds-sr-tab${i === room ? " on" : ""}`}
              onClick={() => goRoom(i)}
            >
              <strong>{r.name}</strong>
              <small>{r.sub}</small>
              <span className="ds-sr-bar" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          className={`ds-sr-stage${dragging ? " is-dragging" : ""}`}
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="ds-sr-scene" ref={sceneRef} style={{ transform: `translateX(${pan}px)` }}>
            <Image src={current.img} alt={current.name} fill sizes="(max-width: 900px) 100vw, 1184px" />
            <span className="ds-sr-veil" aria-hidden="true" />

            {current.products.map((p, i) => {
              const s = p
              /* A device stands on the surface its mark names: the cut-out is anchored
                 bottom-centre at (x, y) and its height is the device's own (h, in % of the
                 scene) — a 1.2 m tower reads twice the height of the 20 cm wall unit instead of
                 every product being the same size. Width follows from the cut-out's
                 proportions, so nothing is stretched. The dot sits on the device's body. */
              const h = p.cut && p.ratio ? p.h : null
              const w = h && p.ratio ? Math.min(16, h / (p.ratio * (16 / 9))) : null
              const dotTop = h ? s.y - h * 0.42 : s.y
              return (
                <Fragment key={`${current.key}-${p.id}`}>
                  {h !== null && w !== null && p.cut ? (
                    <div
                      className={`ds-sr-prop${spot === i ? " on" : ""}`}
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        width: `${w}%`,
                        zIndex: Math.round(s.y),
                      }}
                    >
                      <Image
                        src={p.cut}
                        alt=""
                        width={240}
                        height={Math.max(1, Math.round(240 * (p.ratio ?? 1)))}
                        sizes="(max-width: 900px) 30vw, 18vw"
                      />
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className={`ds-sr-dot${spot === i ? " on" : ""}`}
                    style={{ left: `${s.x}%`, top: `${dotTop}%` }}
                    aria-label={`${p.title} · ${p.price}`}
                    onClick={() => (spot === i ? closeCard() : setSpot(i))}
                    onMouseEnter={() => {
                      if (!matchMedia("(hover: hover)").matches) return
                      cancelClose()
                      if (spot !== i) setSpot(i)
                    }}
                    onMouseLeave={() => {
                      if (matchMedia("(hover: hover)").matches) scheduleClose()
                    }}
                  >
                    <span className="ds-sr-tip">
                      {p.title} · {p.price}
                    </span>
                  </button>
                </Fragment>
              )
            })}
          </div>

          <div className="ds-sr-meta">
            <div className="big">{current.sub}</div>
            <div className="small">
              {current.products.length}{" "}
              {current.products.length === 1 ? labels.productOne : labels.productsN}
            </div>
          </div>

          <div className="ds-sr-hint">
            <i aria-hidden="true" />
            <span>{labels.hint}</span>
          </div>

          <button
            type="button"
            className="ds-sr-nav ds-sr-prev"
            aria-label={labels.prev}
            onClick={() => goRoom(room - 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="ds-sr-nav ds-sr-next"
            aria-label={labels.next}
            onClick={() => goRoom(room + 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {activeProduct && (
            <article
              className="ds-sr-card"
              ref={cardRef}
              onMouseEnter={cancelClose}
              onMouseLeave={() => {
                if (matchMedia("(hover: hover)").matches) scheduleClose()
              }}
            >
              <button type="button" className="ds-sr-x" aria-label={labels.close} onClick={closeCard}>
                <span aria-hidden="true">✕</span>
              </button>
              <div className="ds-sr-row">
                <div className="ds-sr-thumb">
                  {activeProduct.image ? (
                    <Image src={activeProduct.image} alt="" fill sizes="84px" />
                  ) : null}
                </div>
                <div>
                  <div className="ds-sr-tag">{activeProduct.tag}</div>
                  <h3>{activeProduct.title}</h3>
                  <div className="ds-sr-price">
                    <b>{activeProduct.price}</b>
                  </div>
                </div>
              </div>
              <div className="ds-sr-actions">
                <button
                  type="button"
                  className={`ds-sr-add${added === activeProduct.id ? " is-added" : ""}`}
                  disabled={pending || !activeProduct.variantId}
                  onClick={() => addOne(activeProduct)}
                >
                  {pending ? labels.adding : added === activeProduct.id ? `✓ ${labels.added}` : labels.add}
                </button>
                <Link className="ds-sr-shop" href={`/product/${activeProduct.handle}`}>
                  {labels.view}
                </Link>
              </div>
            </article>
          )}
        </div>

        <div className="ds-sr-strip-head">
          <div>
            <h3>
              {labels.inRoom} — {current.name}
            </h3>
            <p>{labels.inRoomSub}</p>
          </div>
          <button type="button" className="ds-sr-bundle" onClick={addRoom} disabled={pending}>
            <span>{pending ? labels.bundleBusy : labels.bundle}</span>
            <span className="amt">
              {labels.total}: {current.total}
            </span>
          </button>
        </div>

        <div className="ds-sr-strip">
          {current.products.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`ds-sr-mini${spot === i ? " on" : ""}`}
              onClick={() => setSpot(i)}
            >
              <div className="ds-sr-mini-img">
                {p.image ? <Image src={p.image} alt="" fill sizes="62px" /> : null}
              </div>
              <span>
                <span className="nm">{p.title}</span>
                <span className="pr">{p.price}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className={`ds-sr-toast${toast ? " show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </section>
  )
}
