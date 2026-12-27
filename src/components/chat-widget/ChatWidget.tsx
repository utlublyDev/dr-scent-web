"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import "./chat-widget.css"
import { CHAT_COPY, type ChatLocale } from "./copy"
import { useChat, type ChatCard, type ChatVariant } from "./useChat"
import { MessageBubble } from "./MessageBubble"
import { IdentityPanel, type IdentityMode } from "./IdentityPanel"
import { ChatProductCard } from "./ChatProductCard"
import { upsellCards } from "@/lib/chat-actions"
import { useCartUI } from "@/components/cart-ui"

const MAX_INPUT = 2000
const PILL_DELAY_MS = 4_000
const PILL_DISMISSED_KEY = "drscent_chat_pill_dismissed"

/**
 * The shopping assistant.
 *
 * Golden Collections pattern, Dr. Scent branding: a delayed bottom-centre pill that sells the
 * catalogue ("Shop Best Sellers"), a panel that opens *with a question already asked*, and
 * product cards as the hero - not a support widget with a chat box.
 *
 * Everything factual (prices, stock, order status, staff replies) comes from the Phase 12
 * webchat API. This component only chooses the words it sends and how the answer is drawn.
 */
export function ChatWidget({
  locale,
  market,
  currency,
  cartId,
  cartUnits = 0,
  cartSubtotal = 0,
  freeOver = 0,
  checkoutHref = null,
}: {
  locale: ChatLocale
  market?: string | null
  currency?: string | null
  cartId?: string | null
  /** Phase 15: cart state from the layout (server) - drives the in-chat free-delivery bar. */
  cartUnits?: number
  cartSubtotal?: number
  freeOver?: number
  /** Phase 15: the Checkout chip is only rendered once the /checkout route exists. */
  checkoutHref?: string | null
}) {
  const copy = CHAT_COPY[locale]
  const cartUI = useCartUI()
  const pathname = usePathname() || "/"
  const productHandle = useMemo(() => {
    const match = /^\/product\/([^/?#]+)/.exec(pathname)
    return match ? decodeURIComponent(match[1]) : null
  }, [pathname])

  const chat = useChat({ locale, market, currency, cartId, path: pathname, productHandle })
  const [open, setOpen] = useState(false)
  const [identityMode, setIdentityMode] = useState<IdentityMode | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [unread, setUnread] = useState(0)
  const [pillReady, setPillReady] = useState(false)
  const [pillDismissed, setPillDismissed] = useState(true)
  /** Post-add state: confirmation text + "Customers also love" row + Checkout/Continue/View cart chips. */
  const [upsell, setUpsell] = useState<{
    handle: string
    title: string
    qty: number
    cards: ChatCard[]
    loading: boolean
  } | null>(null)

  const panelRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const autoSent = useRef(false)

  // The pill waits a few seconds: landing on the page should show the shop, not a popup.
  // Both states are set inside the timer callback (never synchronously in the effect) so the
  // server-rendered markup and the first client render stay identical.
  useEffect(() => {
    const timer = setTimeout(() => {
      setPillDismissed(window.sessionStorage.getItem(PILL_DISMISSED_KEY) === "1")
      setPillReady(true)
    }, PILL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  const dismissPill = useCallback(() => {
    setPillDismissed(true)
    window.sessionStorage.setItem(PILL_DISMISSED_KEY, "1")
  }, [])

  const statusKey =
    chat.status === "HUMAN_ACTIVE"
      ? "human"
      : chat.status === "WAITING_FOR_HUMAN"
        ? "waiting"
        : chat.connection === "error" || chat.connection === "reconnecting"
          ? "offline"
          : "ai"

  const subtitle =
    statusKey === "human"
      ? copy.subtitleHuman
      : statusKey === "waiting"
        ? copy.subtitleWaiting
        : statusKey === "offline"
          ? copy.subtitleOffline
          : copy.subtitleAssistant

  const openPanel = useCallback(() => {
    setOpen(true)
    setUnread(0)
    void chat.start()
  }, [chat])

  const closePanel = useCallback(() => {
    setOpen(false)
    setIdentityMode(null)
    setMenuOpen(false)
    pillRef.current?.focus()
  }, [])

  /**
   * The reference behaviour: opening the panel asks the question for the visitor, so the first
   * thing on screen is a row of products. Sent once, and never over an existing history.
   */
  useEffect(() => {
    if (!open || !chat.started || autoSent.current) return
    if (chat.messages.some((m) => m.senderType === "CUSTOMER")) {
      autoSent.current = true
      return
    }
    autoSent.current = true
    void chat.send(copy.bestSellersPrompt)
  }, [open, chat, copy.bestSellersPrompt])

  // Esc closes the menu, then the panel; Tab is trapped inside the dialog while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        if (menuOpen) setMenuOpen(false)
        else closePanel()
        return
      }
      if (event.key !== "Tab" || !panelRef.current) return
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    const timer = setTimeout(() => composerRef.current?.focus(), 80)
    return () => {
      window.removeEventListener("keydown", onKey)
      clearTimeout(timer)
    }
  }, [open, closePanel, menuOpen])

  // Clicking anywhere outside the menu closes it.
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [menuOpen])

  // Body scroll lock on the mobile sheet only; the desktop panel must not freeze the page.
  useEffect(() => {
    if (!open) return
    const mobile = window.matchMedia("(max-width: 720px)")
    const apply = () => {
      document.body.style.overflow = mobile.matches ? "hidden" : ""
    }
    apply()
    mobile.addEventListener("change", apply)
    return () => {
      mobile.removeEventListener("change", apply)
      document.body.style.overflow = ""
    }
  }, [open])

  // Unread count for replies that arrive while the panel is closed.
  const seen = useRef(0)
  useEffect(() => {
    const incoming = chat.messages.filter((m) => m.senderType !== "CUSTOMER").length
    if (incoming > seen.current) {
      if (!open) setUnread((u) => u + (incoming - seen.current))
      seen.current = incoming
    }
  }, [chat.messages, open])

  // Keep the newest turn in view without a jump: the list is scrolled after paint.
  useEffect(() => {
    if (!open) return
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [chat.messages, chat.typing, open])

  const submit = useCallback(() => {
    const text = draft.trim()
    if (!text || chat.sending) return
    setDraft("")
    void chat.send(text)
  }, [chat, draft])

  const onChip = useCallback(
    (text: string) => {
      void chat.send(text)
    },
    [chat],
  )

  /**
   * The card just wrote a real line (server action). Nothing pops open: the bubble confirms,
   * the upsell row fills from the same category, and the chips offer Checkout / Continue / cart.
   */
  const onAdded = useCallback(
    (card: ChatCard, variant: ChatVariant, qty: number) => {
      setUpsell({ handle: card.handle, title: card.title, qty, cards: [], loading: true })
      cartUI.pulse()
      void upsellCards(card.handle)
        .then((cards) => {
          setUpsell((u) => (u && u.handle === card.handle ? { ...u, cards, loading: false } : u))
        })
        .catch(() => {
          setUpsell((u) => (u && u.handle === card.handle ? { ...u, loading: false } : u))
        })
      void variant
    },
    [cartUI],
  )

  const money = useCallback(
    (n: number) => {
      const cur = (currency ?? "aed").toUpperCase()
      const zero = cur === "KWD" || cur === "BHD" || cur === "OMR"
      return new Intl.NumberFormat("en-AE", {
        style: "currency",
        currency: cur,
        maximumFractionDigits: 2,
        minimumFractionDigits: n % 1 === 0 && !zero ? 0 : 2,
      }).format(n)
    },
    [currency],
  )
  const freeRemaining = freeOver > 0 ? Math.max(0, freeOver - cartSubtotal) : 0
  const freePct = freeOver > 0 ? Math.min(100, Math.round((cartSubtotal / freeOver) * 100)) : 0
  const showShipBar = cartUnits > 0 && freeOver > 0

  const lastId = chat.messages.length ? chat.messages[chat.messages.length - 1].id : null
  // Starter chips are shopping-led and belong to the UI: the API's service chips still arrive on
  // each reply, and those win wherever they exist.
  const lastMessage = chat.messages.length ? chat.messages[chat.messages.length - 1] : null
  const showStarterChips = Boolean(lastMessage && lastMessage.senderType !== "CUSTOMER" && !lastMessage.chips?.length)

  const onHuman = useCallback(() => {
    setMenuOpen(false)
    void chat.send(copy.talkToHuman)
  }, [chat, copy.talkToHuman])

  const hidePillForCart = pathname.startsWith("/cart")
  const showPill = pillReady && !pillDismissed && !open && !hidePillForCart

  return (
    <>
      {showPill && (
        <div className="ds-chat-pill-wrap">
          <button
            ref={pillRef}
            type="button"
            className="ds-chat-pill"
            onClick={openPanel}
            aria-expanded={open}
            aria-controls="ds-chat-panel"
            aria-label={copy.pillShop}
          >
            <span className="ds-chat-sparkle" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" fill="currentColor" />
                <path d="M18.5 15.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3Z" fill="currentColor" opacity="0.75" />
              </svg>
            </span>
            <span className="ds-chat-pill-label">{copy.pillShop}</span>
            {unread > 0 && (
              <span className="ds-chat-pill-badge" aria-label={`${unread}`}>
                {unread}
              </span>
            )}
          </button>
          <button
            type="button"
            className="ds-chat-pill-close"
            onClick={dismissPill}
            aria-label={copy.pillDismiss}
            title={copy.pillDismiss}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      <div
        id="ds-chat-panel"
        ref={panelRef}
        className={`ds-chat-panel ${open ? "ds-chat-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-label={copy.titleAi}
        aria-hidden={!open}
        inert={!open}
      >
        <header className="ds-chat-head">
          <span className="ds-chat-avatar" aria-hidden="true">
            <span>د.س</span>
          </span>
          <div className="ds-chat-head-text">
            <strong>{copy.titleAi}</strong>
            <span className={`ds-chat-sub ds-chat-sub-${statusKey}`}>
              <i aria-hidden="true" />
              {subtitle}
            </span>
          </div>

          <div className="ds-chat-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="ds-chat-iconbtn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={copy.menu}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="5.5" r="1.5" fill="currentColor" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                <circle cx="12" cy="18.5" r="1.5" fill="currentColor" />
              </svg>
            </button>
            {menuOpen && (
              <div className="ds-chat-menu" role="menu" aria-label={copy.menu}>
                <button
                  type="button"
                  role="menuitem"
                  className="ds-chat-menu-item"
                  onClick={() => {
                    setMenuOpen(false)
                    setIdentityMode(identityMode === "email" ? null : "email")
                  }}
                >
                  {chat.identity.emailVerified ? `✓ ${copy.identityEmailVerified}` : copy.trackOrder}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="ds-chat-menu-item"
                  onClick={() => {
                    setMenuOpen(false)
                    setIdentityMode(identityMode === "phone" ? null : "phone")
                  }}
                >
                  {chat.identity.linked ? `✓ ${copy.identityVerified}` : copy.linkWhatsApp}
                </button>
                <button type="button" role="menuitem" className="ds-chat-menu-item" onClick={onHuman}>
                  {copy.talkToHuman}
                </button>
              </div>
            )}
          </div>

          <button type="button" className="ds-chat-iconbtn" onClick={closePanel} aria-label={copy.close}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        {identityMode && (
          <IdentityPanel
            mode={identityMode}
            copy={copy}
            onClose={() => setIdentityMode(null)}
            startEmail={chat.startEmail}
            confirmEmail={chat.confirmEmail}
            startPhone={chat.startPhone}
            confirmPhone={chat.confirmPhone}
          />
        )}

        {/* Connection is shown on its own line: a thread can be owned by a human AND offline, and
            hiding the reconnect state behind the status would tell the visitor the line is fine. */}
        {chat.connection !== "open" && chat.connection !== "idle" && (
          <p className="ds-chat-banner ds-chat-banner-conn" role="status">
            {chat.connection === "connecting" ? copy.working : copy.reconnecting}
          </p>
        )}

        {(chat.status === "WAITING_FOR_HUMAN" || chat.status === "HUMAN_ACTIVE") && (
          <p className="ds-chat-banner" role="status">
            {chat.status === "HUMAN_ACTIVE" ? copy.humanNotice : copy.waitingNotice}
          </p>
        )}

        <div className="ds-chat-list" ref={listRef} aria-live="polite" aria-relevant="additions text">
          {chat.messages.length === 0 && !chat.typing && <p className="ds-chat-empty">{copy.empty}</p>}
          {chat.messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              copy={copy}
              showChips={message.id === lastId && !chat.sending && Boolean(message.chips?.length)}
              onChip={onChip}
              onAdded={onAdded}
            />
          ))}
          {/* Phase 15: after an in-chat add - confirmation, cross-sell shelf, action chips. */}
          {upsell && (
            <div className="ds-chat-row ds-chat-postadd">
              <div className="ds-chat-bubble">
                <span className="ds-chat-who">{copy.titleAi}</span>
                <p className="ds-chat-text">
                  <span aria-hidden="true">✓</span> {copy.addedBubble}: {upsell.title}
                  {upsell.qty > 1 ? ` × ${upsell.qty}` : ""}
                </p>
              </div>
              {(upsell.loading || upsell.cards.length > 0) && (
                <div className="ds-chat-upsell">
                  <span className="ds-chat-upsell-title">{copy.upsellTitle}</span>
                  {upsell.cards.length > 0 ? (
                    <ul className="ds-chat-cards ds-chat-cards-scroll">
                      {upsell.cards.map((card) => (
                        <li key={`up-${card.handle}`} className="ds-chat-card">
                          <ChatProductCard card={card} copy={copy} onAdded={onAdded} compact />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="ds-chat-upsell-loading" aria-hidden="true">
                      …
                    </span>
                  )}
                </div>
              )}
              <div className="ds-chat-chips ds-chat-postadd-chips" role="group" aria-label={copy.quickActions}>
                {checkoutHref && (
                  <Link className="ds-chat-chip ds-chat-chip-primary" href={checkoutHref} onClick={() => setOpen(false)}>
                    {copy.chipCheckout}
                  </Link>
                )}
                <button type="button" className="ds-chat-chip" onClick={() => setUpsell(null)}>
                  {copy.chipContinue}
                </button>
                <button type="button" className="ds-chat-chip" onClick={() => cartUI.open()}>
                  {copy.chipViewCart}
                </button>
              </div>
            </div>
          )}
          {showStarterChips && !chat.typing && (
            <div className="ds-chat-chips ds-chat-chips-starter" role="group" aria-label={copy.quickActions}>
              {copy.starterChips.map((chip) => (
                <button key={chip.label} type="button" className="ds-chat-chip" onClick={() => onChip(chip.prompt)}>
                  {chip.label}
                </button>
              ))}
            </div>
          )}
          {chat.typing && (
            <div className="ds-chat-typing" role="status" aria-label={copy.typing}>
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <em>{copy.typing}</em>
            </div>
          )}
        </div>

        {(chat.error || chat.connection === "error") && (
          <div className="ds-chat-errorbar" role="alert">
            <span>{chat.error === "send" ? copy.sendFailed : copy.offline}</span>
            <button type="button" className="ds-chat-link" onClick={chat.retry}>
              {copy.retry}
            </button>
          </div>
        )}

        {/* Phase 15: free-delivery progress from the real Medusa threshold (region metadata). */}
        {showShipBar && (
          <div className="ds-chat-ship" role="status">
            <span className="ds-chat-ship-copy">
              {freeRemaining > 0 ? (
                <>
                  <b>{money(freeRemaining)}</b> {copy.addMoreForFree}
                </>
              ) : (
                <span className="ds-chat-ship-earned">
                  <span aria-hidden="true">✓</span> {copy.freeDeliveryUnlocked}
                </span>
              )}
            </span>
            <span className="ds-chat-ship-bar" aria-hidden="true">
              <i style={{ width: `${freePct}%` }} />
            </span>
          </div>
        )}

        <form
          className="ds-chat-composer"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <textarea
            ref={composerRef}
            className="ds-chat-input ds-chat-textarea"
            rows={1}
            maxLength={MAX_INPUT}
            placeholder={copy.composerPlaceholder}
            aria-label={copy.composerPlaceholder}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault()
                submit()
              }
            }}
          />
          <button
            type="submit"
            className="ds-chat-send"
            disabled={!draft.trim() || chat.sending || chat.connection === "error"}
            aria-label={copy.send}
          >
            {chat.sending ? copy.sending : copy.send}
          </button>
        </form>
        <p className="ds-chat-fineprint">
          <span dir="ltr">Dr. Scent AI</span> · {copy.subtitleAssistant}
        </p>
      </div>
    </>
  )
}
