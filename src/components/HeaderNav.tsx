"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

/** Desktop navigation with an accurate current-page pill (the header is a server component). */
export function HeaderNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname()
  return (
    <nav className="ds-main" aria-label="Main">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
