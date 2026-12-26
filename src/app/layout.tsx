import type { Metadata, Viewport } from "next"
import Link from "next/link"
import { Inter, El_Messiri } from "next/font/google"
import "./globals.css"
import "./dr-scent.css"

import { getCart } from "@/lib/cart"
import { getCategories } from "@/lib/catalog"
import { getActiveRegion, getRegions } from "@/lib/region"
import { getWishlist } from "@/lib/wishlist"
import { getCustomer } from "@/lib/auth"
import { dirOf, getLocale, translator } from "@/lib/i18n"
import { setLocale } from "@/lib/session"
import { RegionSelect } from "@/components/RegionSelect"
import { HeaderNav } from "@/components/HeaderNav"
import { CartProvider, CartButton } from "@/components/cart-ui"
import { CartDrawer, type DrawerLine } from "@/components/CartDrawer"
import { TabBar } from "@/components/TabBar"
import { artFor } from "@/components/ProductStage"

export const instant = false

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
})

/* Arabic display face. El Messiri is a variable font (400–700 on Google Fonts), so the whole
   weight range comes down in one file and headings no longer need a synthesised bold. */
const messiri = El_Messiri({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-messiri",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Dr. Scent — Breathe of Joy",
  description:
    "Premium home and commercial scenting across the GCC: diffusers, aroma oils and refills, delivered.",
}

export const viewport: Viewport = {
  themeColor: "#0B0B0F",
  colorScheme: "dark",
}

const COUNTRY_LABEL: Record<string, string> = {
  aed: "🇦🇪 UAE · AED",
  sar: "🇸🇦 KSA · SAR",
  qar: "🇶🇦 Qatar · QAR",
  kwd: "🇰🇼 Kuwait · KWD",
  bhd: "🇧🇭 Bahrain · BHD",
  omr: "🇴🇲 Oman · OMR",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, cart, categories, regions, active, wishlist, customer] = await Promise.all([
    getLocale(),
    getCart(),
    getCategories(),
    getRegions(),
    getActiveRegion(),
    getWishlist(),
    getCustomer(),
  ])

  const t = translator(locale)
  const dir = dirOf(locale)
  const other = locale === "ar" ? "en" : "ar"

  // Badge = distinct lines ("2 items"), not the sum of quantities: a cart holding 2 products with
  // 17 and 2 units used to badge "19" while the cart page listed two rows.
  const count = cart?.items?.length ?? 0
  const units = (cart?.items ?? []).reduce((s, i) => s + (i.quantity ?? 0), 0)
  const currency = cart?.currency_code ?? active.currency_code ?? "aed"

  const lines: DrawerLine[] = (cart?.items ?? []).map((item) => {
    const handle = item.product_handle ?? item.product?.handle ?? ""
    const art = artFor(handle)
    const unit = item.unit_price ?? 0
    return {
      id: item.id,
      handle,
      title: item.product_title ?? item.title ?? "",
      variant: item.variant_title ?? item.variant?.title ?? null,
      qty: item.quantity ?? 1,
      unitPrice: unit,
      lineTotal: unit * (item.quantity ?? 1),
      art: art.art,
      photo: art.photo,
      thumb: art.thumb ?? item.thumbnail ?? null,
      subscription: (item as { metadata?: { subscription?: string } }).metadata?.subscription ?? null,
    }
  })

  const options = regions.map((r: { id: string; name: string; currency_code?: string }) => ({
    id: r.id,
    label:
      COUNTRY_LABEL[r.currency_code?.toLowerCase() ?? ""] ??
      `${r.name} · ${r.currency_code?.toUpperCase() ?? ""}`,
    current: r.id === active.id,
  }))

  const navItems = [
    { href: "/", label: t("nav.home") },
    { href: "/shop", label: t("nav.shop") },
    { href: "/device", label: t("nav.device") },
    { href: "/subscribe", label: t("nav.subscribe") },
    { href: "/loyalty", label: t("nav.loyalty") },
    { href: "/orders", label: t("nav.orders") },
  ]

  const tabs = [
    { href: "/", icon: "⌂", key: "home" },
    { href: "/shop", icon: "✦", key: "shop" },
    { href: "/device", icon: "◉", key: "device" },
    { href: "/loyalty", icon: "♛", key: "loyalty" },
    { href: "/cart", icon: "⌾", key: "cart" },
  ]

  return (
    <html lang={locale} dir={dir} className={`${inter.variable} ${messiri.variable}`}>
      <body>
        <CartProvider>
          <a className="ds-skip" href="#main">
            {locale === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}
          </a>

          <div className="ds-announce">
            <span>{t("announce.delivery")}</span>
            <span className="ds-announce-dot" aria-hidden="true">
              ·
            </span>
            <span>{t("announce.subscribe")}</span>
          </div>

          <header>
            <div className="ds-wrap ds-header-in">
              <Link href="/" className="ds-logo ds-logo-mark" aria-label="Dr. Scent — Breeze of Joy">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/dr-scent-logo-ink.svg" alt="Dr. Scent" width={140} height={128} />
              </Link>

              <HeaderNav items={navItems} />

              <div className="ds-header-actions">
                <RegionSelect regions={options} label={t("header.market")} />

                <form action={setLocale} className="ds-lang-form">
                  <input type="hidden" name="locale" value={other} />
                  <button className="ds-lang-btn" aria-label={t("header.langLabel")} title={t("header.langLabel")}>
                    {t("header.lang")}
                  </button>
                </form>

                <Link
                  href={customer ? "/account" : "/account/login"}
                  className="ds-icon-btn ds-account-link-icon"
                  aria-label={customer ? t("nav.account") : locale === "ar" ? "تسجيل الدخول" : "Sign in"}
                  title={customer ? customer.email : locale === "ar" ? "تسجيل الدخول" : "Sign in"}
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path
                      d="M4.8 20c.9-3.7 3.8-5.6 7.2-5.6s6.3 1.9 7.2 5.6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  {customer && <span className="ds-dot ds-g ds-account-dot" aria-hidden="true" />}
                </Link>

                <Link href="/wishlist" className="ds-icon-btn ds-wish-link" aria-label={t("nav.wishlist")}>
                  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {wishlist.length > 0 && <span className="ds-wish-count">{wishlist.length}</span>}
                </Link>

                <CartButton count={count} label={t("header.cart")} />
              </div>
            </div>
          </header>

          <main id="main">{children}</main>

          <footer>
            <div className="ds-wrap ds-footer-grid">
              <div>
                <div className="ds-logo ds-logo-mark ds-logo-foot">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/dr-scent-logo-ink.svg" alt="Dr. Scent — Breeze of Joy" width={168} height={153} />
                </div>
                <p className="ds-footer-markets">{t("footer.markets")}</p>
                <div className="ds-tech-strip">
                  <span>Medusa v2</span>
                  <span>Tabby · Tamara</span>
                  <span>Click &amp; collect</span>
                </div>
              </div>

              <div>
                <h4>{t("footer.shop")}</h4>
                <ul>
                  {categories.slice(0, 5).map((c: { id: string; name: string; handle: string }) => (
                    <li key={c.id}>
                      <Link href={`/shop?cat=${c.handle}`}>{c.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4>{t("footer.account")}</h4>
                <ul>
                  <li>
                    <Link href="/device">{t("nav.device")}</Link>
                  </li>
                  <li>
                    <Link href="/subscribe">{t("nav.subscribe")}</Link>
                  </li>
                  <li>
                    <Link href="/loyalty">{t("nav.loyalty")}</Link>
                  </li>
                  <li>
                    <Link href={customer ? "/account" : "/account/login"}>{t("nav.account")}</Link>
                  </li>
                  <li>
                    <Link href="/orders">{t("nav.orders")}</Link>
                  </li>
                  <li>
                    <Link href="/wishlist">{t("nav.wishlist")}</Link>
                  </li>
                  <li>
                    <Link href="/cart">{t("nav.cart")}</Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4>{t("footer.help")}</h4>
                <ul>
                  <li>{t("footer.shipping")}</li>
                  <li>{t("footer.warranty")}</li>
                  <li>{t("footer.contact")}</li>
                  <li>care@dr-scent.com</li>
                </ul>
              </div>
            </div>

            <div className="ds-wrap ds-footer-base">
              <span>
                © {new Date().getFullYear()} Dr. Scent. {t("footer.rights")}
              </span>
              <span>{t("footer.built")}</span>
            </div>
          </footer>

          <TabBar
            items={tabs}
            count={count}
            labels={{
              home: t("nav.home"),
              shop: t("nav.shop"),
              device: t("nav.device"),
              loyalty: t("nav.loyalty"),
              cart: t("nav.cart"),
            }}
          />

          <CartDrawer
            lines={lines}
            currency={currency}
            copy={{
              title: t("drawer.title"),
              empty: t("drawer.empty"),
              emptySub: t("drawer.emptySub"),
              browse: t("drawer.browse"),
              subtotal: t("drawer.subtotal"),
              checkout: t("drawer.checkout"),
              viewCart: t("drawer.viewCart"),
              freeFrom: t("drawer.freeFrom"),
              freeEarned: t("drawer.freeEarned"),
              remove: t("drawer.remove"),
              close: t("drawer.close"),
              qty: t("qty.label"),
              units: t("cart.units"),
            }}
          />
        </CartProvider>
      </body>
    </html>
  )
}
