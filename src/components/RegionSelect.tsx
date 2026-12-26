"use client"

import { useRef } from "react"
import { setRegion } from "@/lib/prefs"

export type RegionOption = { id: string; label: string; current: boolean }

/**
 * Market selector. The regions and the active market are resolved on the server; this component only
 * submits the form when the choice changes, so the switch still works through a Server Action.
 */
export function RegionSelect({ regions, label }: { regions: RegionOption[]; label: string }) {
  const formRef = useRef<HTMLFormElement>(null)

  return (
    <form ref={formRef} action={setRegion}>
      <select
        className="ds-region-select"
        name="region_id"
        defaultValue={regions.find((r) => r.current)?.id ?? regions[0]?.id}
        aria-label={label}
        onChange={() => formRef.current?.requestSubmit()}
      >
        {regions.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
    </form>
  )
}
