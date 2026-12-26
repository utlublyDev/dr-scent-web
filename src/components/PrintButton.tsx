"use client"

/** Opens the browser's print dialog — "Save as PDF" turns the invoice page into the e-invoice file. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button className="ds-btn ds-btn-gold ds-no-print" type="button" onClick={() => window.print()}>
      {label}
    </button>
  )
}
