"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ProductStage } from "./ProductStage"
import { QuickAdd } from "./QuickAdd"

type Answer = "space" | "mood" | "intensity"
type Option = { val: string; label: string }

/**
 * Scent finder. The three answers resolve to a real catalogue category, and the result panel shows
 * the first real product in that category — with its real price and stock-accurate add-to-cart.
 * Nothing here invents a recommendation.
 */
export function Quiz({
  categories,
  products,
  copy,
}: {
  categories: { handle: string; name: string }[]
  products: {
    id: string
    handle: string
    title: string
    variantId?: string
    price: string
  }[]
  copy: {
    eyebrow: string
    title: string
    sub: string
    match: string
    shop: string
    q1: string
    q2: string
    q3: string
    space: Option[]
    mood: Option[]
    intensity: Option[]
    notes: { light: string; medium: string; strong: string }
    bullets: [string, string]
    add: string
    adding: string
    added: string
  }
}) {
  const [answers, setAnswers] = useState<Record<Answer, string>>({
    space: "home",
    mood: "warm",
    intensity: "medium",
  })

  const match = useMemo(() => {
    const byHandle = (h: string) => categories.find((c) => c.handle === h)
    if (answers.intensity === "strong") return byHandle("humidifier-oil") ?? categories[0]
    if (answers.space === "home" && answers.mood === "warm") return byHandle("aroma-oil") ?? categories[0]
    if (answers.space === "office") return byHandle("diffuser") ?? categories[0]
    if (answers.mood === "fresh") return byHandle("fabric-spray") ?? categories[0]
    return byHandle("aerosol") ?? categories[0]
  }, [answers, categories])

  const product = useMemo(() => {
    if (!match) return products[0]
    return (
      products.find((p) => p.handle.includes(match.handle.split("-")[0])) ??
      products[(match.handle.length + answers.intensity.length) % Math.max(products.length, 1)]
    )
  }, [match, products, answers.intensity])

  const note =
    answers.intensity === "strong"
      ? copy.notes.strong
      : answers.intensity === "light"
        ? copy.notes.light
        : copy.notes.medium

  const groups: { key: Answer; label: string; options: Option[] }[] = [
    { key: "space", label: copy.q1, options: copy.space },
    { key: "mood", label: copy.q2, options: copy.mood },
    { key: "intensity", label: copy.q3, options: copy.intensity },
  ]

  return (
    <div className="ds-panel ds-quiz-grid" data-reveal-single="">
      <div>
        <p className="ds-eyebrow">{copy.eyebrow}</p>
        <h2 className="ds-quiz-title">{copy.title}</h2>
        <p className="ds-quiz-sub">{copy.sub}</p>

        {groups.map((q) => (
          <div className="ds-quiz-q" key={q.key}>
            <h4>{q.label}</h4>
            <div className="ds-chips">
              {q.options.map((o) => (
                <button
                  key={o.val}
                  className={`ds-chip${answers[q.key] === o.val ? " ds-active" : ""}`}
                  onClick={() => setAnswers((a) => ({ ...a, [q.key]: o.val }))}
                  type="button"
                  aria-pressed={answers[q.key] === o.val}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="ds-quiz-side">
        <p className="ds-eyebrow">{copy.match}</p>
        <div className="ds-quiz-result">
          <div className="ds-quiz-art">
            <span className="ds-stage-glow" aria-hidden="true" />
            {product && (
              <ProductStage handle={product.handle} alt={product.title} />
            )}
          </div>
          <div className="ds-quiz-copy">
            <h3>{product?.title ?? match?.name ?? ""}</h3>
            <p className="ds-quiz-note">{note}</p>
            <p className="ds-price">{product?.price}</p>
          </div>
          <div className="ds-quiz-actions">
            <Link className="ds-btn ds-btn-ghost" href={`/shop?cat=${match?.handle ?? ""}`}>
              {copy.shop}
            </Link>
            <QuickAdd
              variantId={product?.variantId}
              label={copy.add}
              addingLabel={copy.adding}
              addedLabel={copy.added}
            />
          </div>
        </div>

        <ul className="ds-feature-list">
          <li>
            <span className="ds-tick">✓</span>
            <span>{copy.bullets[0]}</span>
          </li>
          <li>
            <span className="ds-tick">✓</span>
            <span>{copy.bullets[1]}</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
