"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { setLocale, switchLocale } from "@/lib/session"

/**
 * Language switch that keeps the shopper where they are.
 *
 * With JS: the action writes the cookie and the page is refreshed in place — the URL never changes,
 * so nothing about the current route is lost (and no stale segment from the router cache is served).
 * Without JS: the form still posts and the action redirects back to the same path.
 */
export function LocaleSwitch({
  locale,
  label,
  title,
}: {
  locale: "en" | "ar"
  label: string
  title: string
}) {
  const router = useRouter()
  const [pending, start] = useTransition()

  return (
    <form
      action={setLocale}
      className="ds-lang-form"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          await switchLocale(locale)
          router.refresh()
        })
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <button className="ds-lang-btn" aria-label={title} title={title} disabled={pending}>
        {label}
      </button>
    </form>
  )
}
