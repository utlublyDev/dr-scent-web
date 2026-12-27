import type { Metadata } from "next"
import Link from "next/link"
import { getLocale, translator } from "@/lib/i18n"

export const instant = false

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return { title: translator(locale)("devicePage.metaTitle") }
}

/**
 * Device control lives in the Dr. Scent app (BLE pairing + WiFi). The web page explains the flow and
 * does not pretend to have a device bound: there is no device account system on the web yet.
 */
export default async function DevicePage() {
  const locale = await getLocale()
  const t = translator(locale)

  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <h2>{t("devicePage.title")}</h2>
          </div>
          <Link className="ds-link-btn" href="/shop">
            {t("devicePage.shopCta")}
          </Link>
        </div>

        <div className="ds-split">
          <div className="ds-panel">
            <h3 style={{ fontSize: 22, marginBottom: 12 }}>{t("devicePage.pairTitle")}</h3>
            <ul className="ds-feature-list">
              <li>
                <span className="ds-tick">1</span>
                <span>{t("devicePage.step1")}</span>
              </li>
              <li>
                <span className="ds-tick">2</span>
                <span>{t("devicePage.step2")}</span>
              </li>
              <li>
                <span className="ds-tick">3</span>
                <span>{t("devicePage.step3")}</span>
              </li>
            </ul>
            <p style={{ color: "var(--muted)", marginTop: 18, fontSize: 14 }}>{t("devicePage.note")}</p>
          </div>

          <div className="ds-panel">
            <div className="ds-stock-list">
              <div className="ds-stock-row">
                <span className="ds-pin">⚪</span>
                <div>
                  <b>{t("devicePage.noDevice")}</b>
                  <small>{t("devicePage.noDeviceSub")}</small>
                </div>
                <span className="ds-end">—</span>
              </div>
            </div>
            {/* no arrow direction work needed: the icon sits inside the translated label */}
            <button className="ds-btn ds-btn-ghost ds-btn-block" style={{ marginTop: 16 }} disabled>
              {t("devicePage.spray")}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
