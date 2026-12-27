"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import "./chat-widget.css"
import { CHAT_COPY, type ChatLocale } from "./copy"
import { useChat } from "./useChat"
import { MessageBubble } from "./MessageBubble"
import { IdentityPanel, type IdentityMode } from "./IdentityPanel"

const MAX_INPUT = 2000

/**
 * The floating consultant.
 *
 * A pill that opens a panel; nothing is sent on open, and the session is only created when the
 * visitor actually opens it. Every message, card and status comes from the Phase 12 webchat API —
 * this component never invents a price, an order or a colleague's reply.
 */
export function ChatWidget({
  locale,
  market,
  currency,
  cartId,
}: {
  locale: ChatLocale
  market?: string | null
  currency?: string | null
  cartId?: string | null
}) {
  const copy = CHAT_COPY[locale]
  const pathname = usePathname() || "/"
  const productHandle = useMemo(() => {
    const match = /^\/product\/([^/?#]+)/.exec(pathname)
    return match ? decodeURIComponent(match[1]) : null
  }, [pathname])

  const chat = useChat({ locale, market, currency, cartId, path: pathname, productHandle })
  const [open, setOpen] = useState(false)
  const [identityMode, setIdentityMode] = useState<IdentityMode | null>(null)
  const [draft, setDraft] = useState("")
  const [unread, setUnread] = useState(0)

  const panelRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)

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
          : copy.subtitleAi

  const openPanel = useCallback(() => {
    setOpen(true)
    setUnread(0)
    void chat.start()
  }, [chat])

  const closePanel = useCallback(() => {
    setOpen(false)
    setIdentityMode(null)
    pillRef.current?.focus()
  }, [])

  // Esc closes; Tab is trapped inside the dialog while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        closePanel()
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
    // Focus the composer so a keyboard visitor can type immediately.
    const timer = setTimeout(() => composerRef.current?.focus(), 60)
    return () => {
      window.removeEventListener("keydown", onKey)
      clearTimeout(timer)
    }
  }, [open, closePanel])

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

  // Unread count for messages that arrive while the panel is closed.
  const seen = useRef(0)
  useEffect(() => {
    const incoming = chat.messages.filter((m) => m.senderType !== "CUSTOMER").length
    if (incoming > seen.current) {
      if (!open) setUnread((u) => u + (incoming - seen.current))
      seen.current = incoming
    }
  }, [chat.messages, open])

  // Keep the newest turn in view.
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

  const lastId = chat.messages.length ? chat.messages[chat.messages.length - 1].id : null

  return (
    <>
      <button
        ref={pillRef}
        type="button"
        className={`ds-chat-pill ${open ? "ds-chat-pill-hidden" : ""}`}
        onClick={openPanel}
        aria-expanded={open}
        aria-controls="ds-chat-panel"
        aria-label={copy.pill}
      >
        <span className="ds-chat-pill-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4.5 5.9A2.4 2.4 0 0 1 6.9 3.5h10.2a2.4 2.4 0 0 1 2.4 2.4v7.3a2.4 2.4 0 0 1-2.4 2.4H10l-4.2 3.3a.6.6 0 0 1-1-.5v-2.8h-.3v-.1a2.4 2.4 0 0 1-2-2.3V5.9Z"
              fill="currentColor"
              opacity="0.14"
            />
            <path
              d="M4.5 5.9A2.4 2.4 0 0 1 6.9 3.5h10.2a2.4 2.4 0 0 1 2.4 2.4v7.3a2.4 2.4 0 0 1-2.4 2.4H10l-4.2 3.3a.6.6 0 0 1-1-.5v-2.8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="9" cy="9.5" r="0.9" fill="currentColor" />
            <circle cx="12.5" cy="9.5" r="0.9" fill="currentColor" />
            <circle cx="16" cy="9.5" r="0.9" fill="currentColor" />
          </svg>
        </span>
        <span className="ds-chat-pill-label">{copy.pill}</span>
        {unread > 0 && (
          <span className="ds-chat-pill-badge" aria-label={`${unread}`}>
            {unread}
          </span>
        )}
      </button>

      <div
        id="ds-chat-panel"
        ref={panelRef}
        className={`ds-chat-panel ${open ? "ds-chat-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-label={copy.title}
        aria-hidden={!open}
        inert={!open}
      >
        <header className="ds-chat-head">
          <span className="ds-chat-avatar" aria-hidden="true">
            <span>د.س</span>
          </span>
          <div className="ds-chat-head-text">
            <strong>{copy.title}</strong>
            <span className={`ds-chat-sub ds-chat-sub-${statusKey}`}>
              <i aria-hidden="true" />
              {subtitle}
            </span>
          </div>
          <button type="button" className="ds-chat-iconbtn" onClick={closePanel} aria-label={copy.close}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="ds-chat-quick">
          <button
            type="button"
            className="ds-chat-quickbtn"
            onClick={() => setIdentityMode(identityMode === "email" ? null : "email")}
            aria-pressed={identityMode === "email"}
          >
            {chat.identity.emailVerified ? `✓ ${copy.identityEmailVerified}` : copy.trackOrder}
          </button>
          <button
            type="button"
            className="ds-chat-quickbtn"
            onClick={() => setIdentityMode(identityMode === "phone" ? null : "phone")}
            aria-pressed={identityMode === "phone"}
          >
            {chat.identity.linked ? `✓ ${copy.identityVerified}` : copy.linkWhatsApp}
          </button>
        </div>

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
          {chat.messages.length === 0 && (
            <div className="ds-chat-row">
              <div className="ds-chat-bubble">
                <span className="ds-chat-who">{copy.title}</span>
                <p className="ds-chat-text">{chat.greeting ?? copy.greetingFallback}</p>
              </div>
              {chat.chips.length > 0 && (
                <div className="ds-chat-chips" role="group" aria-label={copy.quickActions}>
                  {chat.chips.map((chip) => (
                    <button key={chip} type="button" className="ds-chat-chip" onClick={() => onChip(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {chat.messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              copy={copy}
              showChips={message.id === lastId && !chat.sending}
              onChip={onChip}
            />
          ))}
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
          <span dir="ltr">Dr. Scent AI</span> · {copy.subtitleAi}
        </p>
      </div>
    </>
  )
}
