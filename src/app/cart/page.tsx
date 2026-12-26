import Link from "next/link"

// Next 16 (cacheComponents): this route reads live commerce data and must not be prerendered.
export const instant = false
import { getCart, checkout, updateLineItem, removeLineItem } from "@/lib/cart"
import { getActiveRegion } from "@/lib/region"
import { ProductMedia } from "@/components/ProductMedia"

export default async function CartPage() {
  const cart = await getCart()
  const region = await getActiveRegion()
  const shipCountry = region.countries?.[0]?.iso_2?.toUpperCase() ?? "AE"

  if (!cart || !cart.items?.length) {
    return (
      <div className="py-24 text-center">
        <h1 className="display text-3xl">Your cart is empty</h1>
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          Stock is held per location, so availability is checked the moment you add something.
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-block border border-[var(--color-gold)] px-6 py-3 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)]"
        >
          Browse the collection
        </Link>
      </div>
    )
  }

  const currency = cart.currency_code ?? "aed"
  const subtotal = cart.item_subtotal ?? cart.subtotal ?? 0

  return (
    <div className="py-14">
      <h1 className="display text-3xl">Cart</h1>
      <p className="eyebrow mt-2">
        {cart.items.length} line item{cart.items.length > 1 ? "s" : ""} · {currency.toUpperCase()}
      </p>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1.35fr_0.65fr]">
        <ul className="divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
          {cart.items.map((item) => (
            <li key={item.id} className="flex items-center gap-5 py-5">
              <ProductMedia src={(item as { thumbnail?: string | null }).thumbnail} alt={item.product_title ?? item.title ?? "Product"} className="h-20 w-20 shrink-0" sizes="80px" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.product_title ?? item.title}</p>
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  {item.variant_title ?? item.variant?.title ?? ""}
                </p>
                <div className="mt-3 flex items-center gap-4">
                  <form
                    action={async (fd: FormData) => {
                      "use server"
                      const q = Number(fd.get("quantity") ?? 1)
                      await updateLineItem(item.id, q)
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      name="quantity"
                      type="number"
                      min={0}
                      defaultValue={item.quantity}
                      className="w-16 border border-[var(--color-line)] bg-[var(--color-surface)] px-2 py-1 text-sm"
                    />
                    <button className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)] hover:text-[var(--color-text)]">
                      Update
                    </button>
                  </form>
                  <form
                    action={async () => {
                      "use server"
                      await removeLineItem(item.id)
                    }}
                  >
                    <button className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)] hover:text-[var(--color-gold)]">
                      Remove
                    </button>
                  </form>
                </div>
              </div>
              <p className="text-sm text-[var(--color-gold)]">
                {new Intl.NumberFormat("en-AE", { style: "currency", currency: currency.toUpperCase() }).format(
                  (item.unit_price ?? 0) * (item.quantity ?? 0)
                )}
              </p>
            </li>
          ))}
        </ul>

        <aside className="h-fit border border-[var(--color-line)] bg-[var(--color-surface)] p-7">
          <h2 className="eyebrow">Checkout</h2>
          <div className="mt-4 flex justify-between text-sm">
            <span className="text-[var(--color-muted)]">Subtotal</span>
            <span>
              {new Intl.NumberFormat("en-AE", { style: "currency", currency: currency.toUpperCase() }).format(subtotal)}
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--color-muted)]">
            Shipping and tax are calculated against this market's service zone when you continue.
          </p>

          <form action={checkout} className="mt-6 space-y-3">
            <Field name="email" label="Email" defaultValue="demo@dr-scent.test" type="email" />
            <div className="grid grid-cols-2 gap-3">
              <Field name="first_name" label="First name" defaultValue="Demo" />
              <Field name="last_name" label="Last name" defaultValue="Buyer" />
            </div>
            <Field name="address_1" label="Address" defaultValue="Dubai Mall, Fashion Avenue" />
            <div className="grid grid-cols-2 gap-3">
              <Field name="city" label="City" defaultValue="Dubai" />
              <Field name="country_code" label="Country (ISO2)" defaultValue={shipCountry.toLowerCase()} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field name="postal_code" label="Postal code" defaultValue="00000" />
              <Field name="phone" label="Phone" defaultValue="+971500000000" />
            </div>
            <button
              type="submit"
              className="mt-2 w-full border border-[var(--color-gold)] px-6 py-3.5 text-xs tracking-[0.18em] uppercase text-[var(--color-gold)] transition hover:bg-[var(--color-gold)] hover:text-[var(--color-ink)]"
            >
              Place order
            </button>
            <p className="text-[11px] leading-relaxed text-[var(--color-muted)]">
              Demo checkout: system payment provider. Stock is reserved on order and consumed at
              fulfilment, exactly as the backend ledger expects.
            </p>
          </form>
        </aside>
      </div>
    </div>
  )
}

function Field({
  name,
  label,
  defaultValue,
  type = "text",
}: {
  name: string
  label: string
  defaultValue?: string
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)]">
        {label}
      </span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        className="w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm outline-none focus:border-[var(--color-gold)]"
      />
    </label>
  )
}
