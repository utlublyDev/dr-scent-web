import type { Metadata } from "next"
import Link from "next/link"
import "./globals.css"
import "./dr-scent.css"
import { getCart } from "@/lib/cart"
import { getCategories } from "@/lib/catalog"
import { getActiveRegion, getRegions } from "@/lib/region"
import { RegionSelect } from "@/components/RegionSelect"

export const metadata: Metadata = {
  title: "Dr. Scent — Breathe of Joy",
  description:
    "Premium home and commercial scenting across the GCC: diffusers, aroma oils and refills, delivered.",
}

export const instant = false

const COUNTRY_LABEL: Record<string, string> = {
  aed: "🇦🇪 UAE · AED",
  sar: "🇸🇦 KSA · SAR",
  qar: "🇶🇦 Qatar · QAR",
  kwd: "🇰🇼 Kuwait · KWD",
  bhd: "🇧🇭 Bahrain · BHD",
  omr: "🇴🇲 Oman · OMR",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [cart, categories, regions, active] = await Promise.all([
    getCart(),
    getCategories(),
    getRegions(),
    getActiveRegion(),
  ])
  const count = (cart?.items ?? []).reduce((s: number, i) => s + (i.quantity ?? 0), 0)

  const options = regions.map((r: { id: string; name: string; currency_code?: string }) => ({
    id: r.id,
    label: COUNTRY_LABEL[r.currency_code?.toLowerCase() ?? ""] ?? `${r.name} · ${r.currency_code?.toUpperCase() ?? ""}`,
    current: r.id === active.id,
  }))

  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="ds-announce">
          Free delivery across the GCC on orders over AED 250 · Subscribe &amp; Save 15% on refills
        </div>

        <header>
          <div className="ds-wrap ds-header-in">
            <Link href="/" className="ds-logo" aria-label="Dr. Scent home">
              DR <span>SCENT</span>
              <small>PARIS · DUBAI · RIYADH</small>
            </Link>

            <nav className="ds-main" aria-label="Main">
              <Link href="/">Home</Link>
              <Link href="/shop">Shop</Link>
              <Link href="/device">My Device</Link>
              <Link href="/subscribe">Subscribe</Link>
              <Link href="/loyalty">Loyalty</Link>
            </nav>

            <div className="ds-header-actions">
              <RegionSelect regions={options} />
              <button className="ds-lang-btn" aria-label="Switch language" title="Arabic — next milestone">
                العربية
              </button>
              <Link href="/cart" className="ds-cart-btn" aria-label="Open cart">
                🛍<span className="ds-cart-count">{count}</span>
              </Link>
            </div>
          </div>
        </header>

        {children}

        <footer className="ds-section" style={{ borderTop: "1px solid var(--border)", paddingTop: 40 }}>
          <div
            className="ds-wrap"
            style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "space-between", color: "var(--muted)", fontSize: 13 }}
          >
            <div>
              <div className="ds-logo" style={{ marginBottom: 10 }}>
                DR <span>SCENT</span>
                <small>BREATHE OF JOY</small>
              </div>
              <p>UAE · KSA · QATAR · KUWAIT · BAHRAIN · OMAN</p>
            </div>
            <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
              <div>
                <p className="ds-eyebrow" style={{ marginBottom: 8 }}>Shop</p>
                {categories.slice(0, 5).map((c: { id: string; name: string; handle: string }) => (
                  <p key={c.id}>
                    <Link href={`/shop?cat=${c.handle}`}>{c.name}</Link>
                  </p>
                ))}
              </div>
              <div>
                <p className="ds-eyebrow" style={{ marginBottom: 8 }}>Account</p>
                <p><Link href="/device">My Device</Link></p>
                <p><Link href="/subscribe">Subscribe &amp; Save</Link></p>
                <p><Link href="/loyalty">Loyalty</Link></p>
                <p><Link href="/cart">Cart</Link></p>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
