"use client"

import type { ChatMessage, ChatCard, ChatVariant } from "./useChat"
import { ChatProductCard } from "./ChatProductCard"
import type { ChatCopy } from "./copy"

const timeFmt = new Intl.DateTimeFormat("en-AE", { hour: "2-digit", minute: "2-digit" })

/**
 * One turn in the panel.
 *
 * Shopping-first composition: the text is a short note, the cards are the answer. Cards break out
 * of the bubble and scroll horizontally, which is what makes the reply read as a shelf rather
 * than a wall of chat. Each card carries its own in-chat add flow (Phase 15).
 */
export function MessageBubble({
  message,
  copy,
  showChips,
  onChip,
  onAdded,
}: {
  message: ChatMessage
  copy: ChatCopy
  showChips: boolean
  onChip: (text: string) => void
  onAdded?: (card: ChatCard, variant: ChatVariant, qty: number) => void
}) {
  const mine = message.senderType === "CUSTOMER"
  const staff = message.senderType === "AGENT"
  const time = (() => {
    const date = new Date(message.createdAt)
    return Number.isNaN(date.getTime()) ? "" : timeFmt.format(date)
  })()

  return (
    <div className={`ds-chat-row ${mine ? "ds-chat-row-me" : ""} ${staff ? "ds-chat-row-staff" : ""}`}>
      <div
        className={`ds-chat-bubble ${mine ? "ds-chat-bubble-me" : ""} ${staff ? "ds-chat-bubble-staff" : ""} ${
          message.pending ? "ds-chat-bubble-pending" : ""
        } ${message.failed ? "ds-chat-bubble-failed" : ""}`}
      >
        {!mine && <span className="ds-chat-who">{staff ? copy.staffLabel : copy.titleAi}</span>}
        {message.body && <p className="ds-chat-text">{message.body}</p>}
        <span className="ds-chat-time">{message.pending ? copy.sending : time}</span>
      </div>

      {message.cards && message.cards.length > 0 && (
        <ul className={`ds-chat-cards ${message.cards.length > 1 ? "ds-chat-cards-scroll" : ""}`}>
          {message.cards.map((card) => (
            <li key={`${card.handle}-${card.variantId ?? "v"}`} className="ds-chat-card">
              <ChatProductCard card={card} copy={copy} onAdded={onAdded} />
            </li>
          ))}
        </ul>
      )}

      {showChips && message.chips && message.chips.length > 0 && (
        <div className="ds-chat-chips" role="group" aria-label={copy.quickActions}>
          {message.chips.map((chip) => (
            <button key={chip} type="button" className="ds-chat-chip" onClick={() => onChip(chip)}>
              {chip}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
