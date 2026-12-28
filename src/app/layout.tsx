import type { Metadata, Viewport } from "next"
import Link from "next/link"
import { El_Messiri, Inter } from "next/font/google"
import "./globals.css"
import "./dr-scent.css"

import { getCart, localizeCartTitles } from "@/lib/cart"
import { getCategories } from "@/lib/catalog"
import { getActiveRegion, getRegions } from "@/lib/region"
import { getWishlist } from "@/lib/wishlist"
import { getCustomer } from "@/lib/auth"
import { dirOf, getLocale, translator } from "@/lib/i18n"
import { getDeliveryPolicy } from "@/lib/policy"
import { LocaleSwitch } from "@/components/LocaleSwitch"
import { RegionSelect } from "@/components/RegionSelect"
import { HeaderNav } from "@/components/HeaderNav"
import { CartProvider, CartButton } from "@/components/cart-ui"
import { CartDrawer, type DrawerLine } from "@/components/CartDrawer"
import { TabBar } from "@/components/TabBar"
import { ChatWidget } from "@/components/chat-widget/ChatWidget"
import { artFor } from "@/components/ProductStage"

export const instant = false

/* One Latin face for the whole English UI — Inter, headlines included.
   Inter is a variable font with a real italic cut, so the mockup's italic accents (hero `em`,
   pull-quotes, the scent caption) stay real italics instead of a synthesised slant. The
   `opsz` axis is left at its default: next/font does not expose it, and 14 is the correct
   optical size for the 12–19px body/price work that dominates the page. */
const inter = Inter({
  subsets: ["latin"],
  style: ["normal", "italic"],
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
  title: "Dr. Scent — Breeze of Joy",
  description:
    "Premium home and commercial scenting across the GCC: diffusers, aroma oils and refills, delivered.",
}

export const viewport: Viewport = {
  themeColor: "#FAF8F4",
  colorScheme: "light",
}

const COUNTRY_LABEL: Record<string, string> = {
  aed: "🇦🇪 UAE · AED",
  sar: "🇸🇦 KSA · SAR",
  qar: "🇶🇦 Qatar · QAR",
  kwd: "🇰🇼 Kuwait · KWD",
  bhd: "🇧🇭 Bahrain · BHD",
  omr: "🇴🇲 Oman · OMR",
}

/* The selector is chrome, not catalogue data — an Arabic shopper should not read "Qatar · QAR". */
const COUNTRY_LABEL_AR: Record<string, string> = {
  aed: "🇦🇪 الإمارات · AED",
  sar: "🇸🇦 السعودية · SAR",
  qar: "🇶🇦 قطر · QAR",
  kwd: "🇰🇼 الكويت · KWD",
  bhd: "🇧🇭 البحرين · BHD",
  omr: "🇴🇲 عُمان · OMR",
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
  // Free-delivery threshold from Medusa region metadata (Phase 15) - the same field the
  // agent quotes; FREE_OVER is only the fallback for an unseeded region.
  const policy = await getDeliveryPolicy(active, locale)

  // a line item keeps the title snapshot from the language it was added in — in Arabic, show the
  // catalogue's current-language title instead
  const titles = locale === "ar" ? await localizeCartTitles(cart) : {}
  const lines: DrawerLine[] = (cart?.items ?? []).map((item) => {
    const handle = item.product_handle ?? item.product?.handle ?? ""
    const art = artFor(handle)
    const unit = item.unit_price ?? 0
    return {
      id: item.id,
      handle,
      title: titles[handle] || item.product_title || item.title || "",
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
  /** goods value (VAT included) of what is in the basket right now */
  const cartSubtotal = lines.reduce((s, l) => s + l.lineTotal, 0)

  const countryLabels = locale === "ar" ? COUNTRY_LABEL_AR : COUNTRY_LABEL
  const options = regions.map((r: { id: string; name: string; currency_code?: string }) => ({
    id: r.id,
    label:
      countryLabels[r.currency_code?.toLowerCase() ?? ""] ??
      `${r.name} · ${r.currency_code?.toUpperCase() ?? ""}`,
    current: r.id === active.id,
  }))

  const navItems = [
    { href: "/", label: t("nav.home") },
    { href: "/shop", label: t("nav.shop") },
    { href: "/device", label: t("nav.device") },
    { href: "/subscribe", label: t("nav.subscribe") },
    { href: "/loyalty", label: t("nav.loyalty") },
    // Orders are account-only: the entry is shown to signed-in shoppers only.
    ...(customer ? [{ href: "/orders", label: t("nav.orders") }] : []),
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

                <LocaleSwitch locale={other} label={t("header.lang")} title={t("header.langLabel")} />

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
                  <img src="/brand/dr-scent-logo.svg" alt="Dr. Scent — Breeze of Joy" width={168} height={153} />
                </div>
                <p className="ds-footer-markets">{t("footer.markets")}</p>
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
                <h4>{t("footer.company")}</h4>
                <ul>
                  <li>
                    <Link href="/about">{t("footer.about")}</Link>
                  </li>
                  <li>
                    <Link href="/scent-solutions">{t("footer.solutions")}</Link>
                  </li>
                  <li>
                    <Link href="/franchise">{t("footer.franchise")}</Link>
                  </li>
                  <li>
                    <Link href="/rentals">{t("footer.rentals")}</Link>
                  </li>
                  <li>
                    <Link href="/partnerships">{t("footer.partnerships")}</Link>
                  </li>
                  <li>
                    <Link href="/membership">{t("footer.membership")}</Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4>{t("footer.help")}</h4>
                <ul>
                  <li>
                    <Link href="/faq">{t("footer.faq")}</Link>
                  </li>
                  <li>
                    <Link href="/delivery">{t("footer.delivery")}</Link>
                  </li>
                  <li>
                    <Link href="/payment">{t("footer.payment")}</Link>
                  </li>
                  <li>
                    <Link href="/returns">{t("footer.returns")}</Link>
                  </li>
                  <li>
                    <Link href="/cancel-order">{t("footer.cancelOrder")}</Link>
                  </li>
                  <li>
                    <Link href="/contact">{t("footer.contact")}</Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4>{t("footer.legal")}</h4>
                <ul>
                  <li>
                    <Link href="/privacy">{t("footer.privacy")}</Link>
                  </li>
                  <li>
                    <Link href="/terms">{t("footer.terms")}</Link>
                  </li>
                  <li>
                    <Link href="/membership-terms">{t("footer.membershipTerms")}</Link>
                  </li>
                  <li>
                    <Link href={customer ? "/account" : "/account/login"}>{t("nav.account")}</Link>
                  </li>
                  {customer && (
                    <li>
                      <Link href="/orders">{t("nav.orders")}</Link>
                    </li>
                  )}
                  <li>
                    <Link href="/wishlist">{t("nav.wishlist")}</Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="ds-wrap ds-footer-base">
              <span>
                © {new Date().getFullYear()} Dr. Scent. {t("footer.rights")}
              </span>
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

          {/* The consultant lives on every page, inside the cart provider so a product card's
              "Add to cart" opens the same drawer the rest of the storefront uses. */}
          <ChatWidget
            locale={locale}
            market={active.currency_code}
            currency={currency}
            cartId={cart?.id ?? null}
            cartUnits={units}
            cartSubtotal={cartSubtotal}
            freeOver={policy.freeOver}
          />

          <CartDrawer
            lines={lines}
            currency={currency}
            freeOver={policy.freeOver}
            promoCode={(cart?.promotions ?? [])[0]?.code ?? null}
            discount={cart?.discount_total ?? 0}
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
              couponPlaceholder: t("coupon.placeholder"),
              couponApply: t("coupon.apply"),
              couponUpdate: t("coupon.update"),
              couponApplied: t("coupon.applied"),
              couponRemove: t("coupon.remove"),
              couponDiscount: t("coupon.discount"),
              couponInvalid: t("coupon.invalid"),
            }}
          />
        </CartProvider>
      </body>
    </html>
  )
}
