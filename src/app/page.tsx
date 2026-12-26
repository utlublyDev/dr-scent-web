import Link from "next/link"

// Next 16 (cacheComponents): this route reads live commerce data and must not be prerendered.
export const instant = false
import { getDefaultRegion, listProducts, lowestPrice, money } from "@/lib/data"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>
}) {
  const { placed } = await searchParams
  const region = await getDefaultRegion()
  const products = await listProducts(region.id, 8)

  return (
    <div>
      <section className="grid gap-12 py-20 md:grid-cols-[1.1fr_0.9fr] md:py-28">
        <div>
          <p className="eyebrow">Home fragrance · Smart diffusers</p>
          <h1 className="display mt-5 text-5xl md:text-6xl">
            Scent that arrives
            <br />
            before the doorbell.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-[var(--color-muted)]">
            Six markets, four locations, per-branch stock. Everything you are about to see is served
            by a live Medusa backend — regions, currencies, pricing and availability are real.
          </p>
          <div className="mt-9 flex items-center gap-4">
            <Link
              href="/shop"
              className="border border-[var(--color-gold)] px-6 py-3 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] transition hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)]"
            >
              Enter the shop
            </Link>
            <span className="eyebrow">{region.name} · {region.currency_code.toUpperCase()}</span>
          </div>
          {placed ? (
            <p className="mt-6 text-sm text-[var(--color-gold-soft)]">Order placed — thank you.</p>
          ) : null}
        </div>

        <div className="relative min-h-[280px] border border-[var(--color-line)] bg-[var(--color-surface)]">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--color-gold)] to-transparent opacity-70" />
          <div className="flex h-full flex-col justify-between p-7">
            <span className="eyebrow">Now shipping</span>
            <div className="space-y-3 text-sm text-[var(--color-muted)]">
              <Row label="Markets" value="6 GCC regions" />
              <Row label="Warehouses" value="Dubai DC · Riyadh DC" />
              <Row label="Ring-fenced" value="Marketplace buffer" />
              <Row label="Availability" value="Per channel, per location" />
            </div>
            <p className="text-xs text-[var(--color-muted)]">
              Prices and stock below come from the Medusa Store API on :9000.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--color-line)] py-14">
        <div className="mb-8 flex items-baseline justify-between">
          <h2 className="display text-2xl">Selected scents</h2>
          <Link href="/shop" className="text-xs tracking-[0.18em] uppercase text-[var(--color-muted)] hover:text-[var(--color-gold)]">
            All products
          </Link>
        </div>

        {products.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No products published to the App channel yet.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.id} className="border border-[var(--color-line)] bg-[var(--color-ink)]">
                <Link href={`/product/${p.handle}`} className="group block p-6">
                  <div className="flex h-40 items-end justify-between border border-[var(--color-line-soft)] bg-[var(--color-surface)] p-4">
                    <span className="text-[11px] tracking-[0.16em] uppercase text-[var(--color-muted)]">
                      {p.collection?.title ?? "Dr. Scent"}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-medium group-hover:text-[var(--color-gold-soft)]">
                    {p.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--color-gold)]">
                    {money(lowestPrice(p), region.currency_code)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--color-line-soft)] pb-2">
      <span className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">{label}</span>
      <span className="text-[var(--color-text)]">{value}</span>
    </div>
  )
}
