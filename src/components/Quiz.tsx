"use client"

import { useMemo, useState } from "react"
import Link from "next/link"

type Answer = "space" | "mood" | "intensity"
const QUESTIONS: { key: Answer; label: string; options: { val: string; label: string }[] }[] = [
  {
    key: "space",
    label: "1 · Where will it scent?",
    options: [
      { val: "home", label: "🏠 Home" },
      { val: "office", label: "🏢 Office" },
      { val: "gym", label: "🏋️ Gym" },
      { val: "hotel", label: "🏨 Hotel / Majlis" },
    ],
  },
  {
    key: "mood",
    label: "2 · Your mood?",
    options: [
      { val: "warm", label: "Warm & woody" },
      { val: "fresh", label: "Fresh & clean" },
      { val: "floral", label: "Soft floral" },
    ],
  },
  {
    key: "intensity",
    label: "3 · Intensity?",
    options: [
      { val: "light", label: "Light" },
      { val: "medium", label: "Medium" },
      { val: "strong", label: "Strong" },
    ],
  },
]

/**
 * Scent finder. The answers map onto real catalogue categories; the result is a link into the
 * filtered shop, never an invented product recommendation.
 */
export function Quiz({ categories }: { categories: { handle: string; name: string }[] }) {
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

  return (
    <div className="ds-panel ds-quiz-grid">
      <div>
        <p className="ds-eyebrow">60-second scent finder</p>
        <h2 style={{ fontSize: "clamp(26px,4vw,36px)", fontWeight: 800, marginBottom: 24 }}>
          Find your signature
        </h2>

        {QUESTIONS.map((q, qi) => (
          <div className="ds-quiz-q" key={q.key} style={qi === QUESTIONS.length - 1 ? { marginBottom: 0 } : undefined}>
            <h4>{q.label}</h4>
            <div className="ds-chips">
              {q.options.map((o) => (
                <button
                  key={o.val}
                  className={`ds-chip${answers[q.key] === o.val ? " ds-active" : ""}`}
                  onClick={() => setAnswers((a) => ({ ...a, [q.key]: o.val }))}
                  type="button"
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <p className="ds-eyebrow">Your match</p>
        <div className="ds-quiz-result">
          <h3 style={{ fontSize: 22, marginBottom: 6 }}>{match?.name ?? "Aroma Oil"}</h3>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            {answers.intensity === "strong"
              ? "Concentrated oils for larger rooms and commercial spaces."
              : "Balanced diffusion for everyday living spaces."}
          </p>
          <Link className="ds-btn ds-btn-gold ds-btn-block" href={`/shop?cat=${match?.handle ?? ""}`}>
            Shop this collection
          </Link>
        </div>
        <ul className="ds-feature-list">
          <li>
            <span className="ds-tick">✓</span>
            <span><b>Sized to your space</b> — no overpowering scent, ever.</span>
          </li>
          <li>
            <span className="ds-tick">✓</span>
            <span><b>Subscribe &amp; Save 15%</b> on refills, cancel anytime.</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
