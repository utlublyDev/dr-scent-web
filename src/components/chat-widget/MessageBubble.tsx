"use client"

import Link from "next/link"
import { QuickAdd } from "@/components/QuickAdd"
import type { ChatCard, ChatMessage } from "./useChat"
import type { ChatCopy } from "./copy"

const timeFmt = new Intl.DateTimeFormat("en-AE", { hour: "2-digit", minute: "2-digit" })

/**
 * One turn in the panel.
 *
 * Shopping-first composition: the text is a short note, the cards are the answer. Cards break out
 * of the bubble and scroll horizontally, which is what makes the reply read as a shelf rather
 * than a wall of chat.
 */
export function MessageBubble({
  message,
  copy,
  showChips,
  onChip,
}: {
  message: ChatMessage
  copy: ChatCopy
  showChips: boolean
  onChip: (text: string) => void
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
              <Link className="ds-chat-card-media" href={card.url || `/product/${card.handle}`} tabIndex={-1} aria-hidden="true">
                <CardArt card={card} />
                {!card.inStock && <span className="ds-chat-oos-badge">{copy.outOfStock}</span>}
              </Link>
              <div className="ds-chat-card-body">
                <Link className="ds-chat-card-title" href={card.url || `/product/${card.handle}`}>
                  {card.title}
                </Link>
                <span className="ds-chat-card-price">{card.price}</span>
                {card.inStock ? (
                  <QuickAdd
                    variantId={card.variantId}
                    label={copy.addToCart}
                    addingLabel={copy.adding}
                    addedLabel={copy.added}
                    className="ds-chat-add"
                    title={card.title}
                  />
                ) : (
                  <span className="ds-chat-oos">{copy.outOfStock}</span>
                )}
              </div>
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

/** Card image: the catalogue photo when present, otherwise a calm monogram tile. */
function CardArt({ card }: { card: ChatCard }) {
  if (card.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="ds-chat-card-img" src={card.imageUrl} alt="" loading="lazy" />
    )
  }
  return (
    <span className="ds-chat-card-img ds-chat-card-mono" aria-hidden="true">
      {card.title.slice(0, 1)}
    </span>
  )
}
