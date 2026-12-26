import { getRegions } from "@/lib/data"
import { getActiveRegion } from "@/lib/region"
import { setRegion } from "@/lib/prefs"

const LABEL: Record<string, string> = {
  aed: "UAE · AED",
  sar: "KSA · SAR",
  qar: "Qatar · QAR",
  kwd: "Kuwait · KWD",
  bhd: "Bahrain · BHD",
  omr: "Oman · OMR",
}

/**
 * Market switcher. Each market is a form submit, so it works without client JS and the change is
 * applied server-side (cookie) before any price is rendered.
 */
export async function RegionSwitcher() {
  const [regions, active] = await Promise.all([getRegions(), getActiveRegion()])

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]">
        <span className="text-[var(--color-text)]">{active.currency_code.toUpperCase()}</span>
        <span className="text-[10px] tracking-[0.14em] uppercase">
          {active.name.length > 18 ? active.name.slice(0, 18) + "…" : active.name}
        </span>
        <span className="text-[9px] opacity-60">▾</span>
      </summary>

      <div className="absolute right-0 z-50 mt-3 w-64 border border-[var(--color-line)] bg-[var(--color-surface)] p-1 shadow-xl">
        <p className="px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)]">
          Ship to
        </p>
        <ul>
          {regions.map((r) => {
            const isActive = r.currency_code === active.currency_code
            return (
              <li key={r.id}>
                <form action={setRegion}>
                  <input type="hidden" name="region_id" value={r.id} />
                  <button
                    type="submit"
                    className={[
                      "flex w-full items-center justify-between px-3 py-2 text-left text-sm transition",
                      isActive
                        ? "text-[var(--color-gold)]"
                        : "text-[var(--color-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
                    ].join(" ")}
                  >
                    <span>{LABEL[r.currency_code] ?? `${r.name} · ${r.currency_code.toUpperCase()}`}</span>
                    {isActive ? <span aria-hidden>•</span> : null}
                  </button>
                </form>
              </li>
            )
          })}
        </ul>
        <p className="border-t border-[var(--color-line)] px-3 py-2 text-[10px] leading-relaxed text-[var(--color-muted)]">
          Switching market starts a new cart — prices and availability are per market.
        </p>
      </div>
    </details>
  )
}
