import Link from "next/link"

export const instant = false
export const metadata = { title: "Loyalty — Dr. Scent" }

/**
 * Loyalty programme page. Tiers are the published programme design; points are not shown as a balance
 * because there is no customer account system on the web yet — the page says so rather than inventing
 * a member balance.
 */
export default function LoyaltyPage() {
  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <p className="ds-eyebrow">Loyalty</p>
            <h2>Breathe of Joy rewards</h2>
          </div>
          <Link className="ds-link-btn" href="/shop">
            Start earning →
          </Link>
        </div>

        <div className="ds-grid ds-cols4" style={{ marginBottom: 24 }}>
          {[
            { name: "Bronze", req: "0 – 999 AED / year", perk: "1 point per AED · free delivery over 250" },
            { name: "Silver", req: "1,000 – 2,499 AED / year", perk: "1.25× points · early access to new scents" },
            { name: "Gold", req: "2,500 – 4,999 AED / year", perk: "1.5× points · free refill every 6 months" },
            { name: "Platinum", req: "5,000+ AED / year", perk: "2× points · concierge scent curation" },
          ].map((t) => (
            <div className="ds-card" key={t.name} style={{ padding: 24 }}>
              <p className="ds-eyebrow">{t.name}</p>
              <h3 style={{ fontSize: 18, margin: "8px 0 6px" }}>{t.req}</h3>
              <p className="ds-notes">{t.perk}</p>
            </div>
          ))}
        </div>

        <div className="ds-panel">
          <p className="ds-eyebrow">Your balance</p>
          <div className="ds-stock-list">
            <div className="ds-stock-row">
              <span className="ds-pin">⚪</span>
              <div>
                <b>No account signed in</b>
                <small>Points appear once customer accounts ship — orders already placed are kept</small>
              </div>
              <span className="ds-end">—</span>
            </div>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
            Deliberately not showing a fake points balance: the programme is designed, the account
            system that would carry it is not built yet.
          </p>
        </div>
      </div>
    </div>
  )
}
