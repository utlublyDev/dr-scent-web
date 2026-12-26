import type { Metadata } from "next"
import Link from "next/link"
import "./globals.css"
import { getCart } from "@/lib/cart"
import { RegionSwitcher } from "@/components/RegionSwitcher"

export const metadata: Metadata = {
  title: "Dr. Scent — Breathe of Joy",
  description: "Home fragrance and smart diffusers. GCC delivery.",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cart = await getCart().catch(() => null)
  const itemCount = (cart?.items ?? []).reduce<number>((n, i) => n + (i.quantity ?? 0), 0)

  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-50 border-b border-[var(--color-line)] bg-[var(--color-ink)]/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-6 px-4 py-4 md:px-6 lg:px-10">
            <Link href="/" className="flex items-baseline gap-3">
              <span className="text-lg font-semibold tracking-[0.28em] text-[var(--color-text)]">
                DR. SCENT
              </span>
              <span className="eyebrow hidden sm:inline">Breathe of Joy</span>
            </Link>
            <nav className="flex items-center gap-6 text-sm">
              <Link href="/shop" className="text-[var(--color-muted)] hover:text-[var(--color-text)]">
                Shop
              </Link>
              <RegionSwitcher />
              <Link href="/cart" className="text-[var(--color-muted)] hover:text-[var(--color-text)]">
                Cart{itemCount ? ` (${itemCount})` : ""}
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10">{children}</main>

        <footer className="mt-24 border-t border-[var(--color-line)]">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2 px-4 py-10 text-xs text-[var(--color-muted)] md:px-6 lg:px-10 sm:flex-row sm:items-center sm:justify-between">
            <span>Dr. Scent — demo storefront on Medusa 2.x</span>
            <span className="tracking-[0.18em] uppercase">UAE · KSA · Qatar · Kuwait · Bahrain · Oman</span>
          </div>
        </footer>
      </body>
    </html>
  )
}
