import type { Metadata } from "next"
import Link from "next/link"
import { getLocale, translator } from "@/lib/i18n"

export const instant = false

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return { title: translator(locale)("loyaltyPage.metaTitle") }
}

/**
 * Loyalty programme page. Tiers are the published programme design; points are not shown as a balance
 * because there is no customer account system on the web yet — the page says so rather than inventing
 * a member balance.
 */
export default async function LoyaltyPage() {
  const locale = await getLocale()
  const t = translator(locale)

  const tiers = [
    { name: t("loyaltyPage.bronze"), req: t("loyaltyPage.bronzeReq"), perk: t("loyaltyPage.bronzePerk") },
    { name: t("loyaltyPage.silver"), req: t("loyaltyPage.silverReq"), perk: t("loyaltyPage.silverPerk") },
    { name: t("loyaltyPage.gold"), req: t("loyaltyPage.goldReq"), perk: t("loyaltyPage.goldPerk") },
    { name: t("loyaltyPage.platinum"), req: t("loyaltyPage.platinumReq"), perk: t("loyaltyPage.platinumPerk") },
  ]

  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <h2>{t("loyaltyPage.title")}</h2>
          </div>
          <Link className="ds-link-btn" href="/shop">
            {t("loyaltyPage.cta")}
          </Link>
        </div>

        <div className="ds-grid ds-cols4" style={{ marginBottom: 24 }}>
          {tiers.map((tier) => (
            <div className="ds-card" key={tier.name} style={{ padding: 24 }}>
              <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>{tier.name}</h3>
              <p className="ds-muted" style={{ fontSize: 13.5, margin: "0 0 10px" }}>
                {tier.req}
              </p>
              <p style={{ fontSize: 13, lineHeight: 1.55, color: "var(--muted)", margin: 0 }}>{tier.perk}</p>
            </div>
          ))}
        </div>

        <div className="ds-panel">
          <div className="ds-stock-list">
            <div className="ds-stock-row">
              <span className="ds-pin">⚪</span>
              <div>
                <b>{t("loyaltyPage.noAccount")}</b>
                <small>{t("loyaltyPage.noAccountSub")}</small>
              </div>
              <span className="ds-end">—</span>
            </div>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>{t("loyaltyPage.disclaimer")}</p>
        </div>
      </div>
    </div>
  )
}
