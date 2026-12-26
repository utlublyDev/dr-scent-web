"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCartUI } from "./cart-ui"

/**
 * Mobile bottom navigation, mirroring the mockup: the desktop header nav is hidden under 900px and
 * the five destinations live at thumb height instead. The cart entry opens the drawer rather than
 * navigating, so the shopper keeps their place.
 */
export function TabBar({
  items,
  count,
  labels,
}: {
  items: { href: string; icon: string; key: string }[]
  count: number
  labels: Record<string, string>
}) {
  const pathname = usePathname()
  const { open } = useCartUI()

  return (
    <nav className="ds-tabbar" aria-label="Mobile">
      {items.map((item) => {
        if (item.key === "cart") {
          return (
            <button key={item.key} onClick={open} aria-label={labels[item.key]}>
              <span className="ds-ic" aria-hidden="true">
                {item.icon}
              </span>
              {labels[item.key]}
              {count > 0 && <span className="ds-cart-count">{count}</span>}
            </button>
          )
        }
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
        return (
          <Link key={item.key} href={item.href} className={active ? "ds-active" : ""} aria-current={active ? "page" : undefined}>
            <span className="ds-ic" aria-hidden="true">
              {item.icon}
            </span>
            {labels[item.key]}
          </Link>
        )
      })}
    </nav>
  )
}
