import Link from "next/link"
import { notFound } from "next/navigation"
import { medusa } from "@/lib/medusa"
import { getLocale, translator } from "@/lib/i18n"
import { artFor } from "@/components/ProductStage"

// live commerce data — never prerender (Next 16 cacheComponents)
export const instant = false

type OrderItem = {
  id: string
  product_handle?: string | null
  product_title?: string | null
  title?: string | null
  variant_title?: string | null
  quantity: number
  unit_price?: number | null
  thumbnail?: string | null
}

type Order = {
  id: string
  display_id?: number | null
  currency_code?: string | null
  status?: string | null
  email?: string | null
  created_at?: string | null
  items?: OrderItem[]
  shipping_address?: {
    first_name?: string | null
    last_name?: string | null
    address_1?: string | null
    city?: string | null
    country_code?: string | null
  } | null
  shipping_methods?: { name?: string | null; amount?: number | null }[] | null
  item_subtotal?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  total?: number | null
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const locale = await getLocale()
  const t = translator(locale)

  let order: Order | null = null
  try {
    const res = await medusa.client.fetch<{ order: Order }>(`/store/orders/${id}`, { method: "GET" })
    order = res.order ?? null
  } catch {
    order = null
  }
  if (!order) notFound()

  const currency = order.currency_code ?? "aed"
  const fmt = (n: number | null | undefined) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: (n ?? 0) % 1 === 0 ? 0 : 3,
    }).format(n ?? 0)

  const placed = order.created_at
    ? new Date(order.created_at).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-AE", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null

  const address = order.shipping_address
  const shipLabel =
    order.shipping_methods?.[0]?.name ?? (locale === "ar" ? "توصيل قياسي" : "Standard delivery")

  return (
    <div className="ds-wrap ds-order-page">
      <div className="ds-order-card" data-reveal-single="">
        <div className="ds-order-tick" aria-hidden="true">
          ✓
        </div>
        <p className="ds-eyebrow">{locale === "ar" ? "تم تأكيد الطلب" : "Order confirmed"}</p>
        <h1>{locale === "ar" ? "شكراً لك." : "Thank you."}</h1>
        <p className="ds-order-lead">
          {locale === "ar" ? (
            <>
              تم تسجيل الطلب <b>#{order.display_id ?? order.id}</b>
              {placed ? ` بتاريخ ${placed}` : ""}. المخزون محجوز الآن في موقع التنفيذ حتى يشحنه المستودع.
            </>
          ) : (
            <>
              Order <b>#{order.display_id ?? order.id}</b> was placed{placed ? ` on ${placed}` : ""}. Stock is
              reserved at the fulfilling location until the warehouse ships it.
            </>
          )}
        </p>

        <ul className="ds-order-lines">
          {(order.items ?? []).map((item) => {
            const art = artFor(item.product_handle ?? "")
            const thumb = art.thumb ?? item.thumbnail ?? null
            const title = item.product_title ?? item.title ?? ""
            return (
              <li key={item.id}>
                <span className="ds-order-art">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt={title} className="ds-thumb-img" />
                  ) : null}
                </span>
                <span className="ds-order-item">
                  <b>{title}</b>
                  <small>
                    {item.variant_title ? `${item.variant_title} · ` : ""}
                    {locale === "ar" ? "الكمية" : "Qty"} {item.quantity}
                  </small>
                </span>
                <span className="ds-order-amount">{fmt((item.unit_price ?? 0) * (item.quantity ?? 1))}</span>
              </li>
            )
          })}
        </ul>

        <div className="ds-order-totals">
          <div className="ds-summary-row">
            <span>{t("drawer.subtotal")}</span>
            <b>{fmt(order.item_subtotal)}</b>
          </div>
          <div className="ds-summary-row">
            <span>{shipLabel}</span>
            <b>{fmt(order.shipping_total)}</b>
          </div>
          {Boolean(order.tax_total) && (
            <div className="ds-summary-row">
              <span>{locale === "ar" ? "الضريبة" : "Tax"}</span>
              <b>{fmt(order.tax_total)}</b>
            </div>
          )}
          <div className="ds-summary-row ds-total">
            <span>{t("order.total")}</span>
            <b>{fmt(order.total)}</b>
          </div>
        </div>

        <div className="ds-order-meta">
          <div>
            <span className="ds-eyebrow">{locale === "ar" ? "التوصيل إلى" : "Delivering to"}</span>
            <p>
              {[address?.first_name, address?.last_name].filter(Boolean).join(" ") || "—"}
              <br />
              {address?.address_1 ?? ""}
              {address?.city ? `, ${address.city}` : ""}
              {address?.country_code ? ` · ${address.country_code.toUpperCase()}` : ""}
            </p>
          </div>
          <div>
            <span className="ds-eyebrow">{locale === "ar" ? "الحالة" : "Status"}</span>
            <p>
              <span className="ds-badge ds-badge-amber">{order.status ?? "pending"}</span>
            </p>
            <p className="ds-muted">{order.email ?? ""}</p>
          </div>
        </div>

        <div className="ds-order-actions">
          <Link className="ds-btn ds-btn-gold" href="/shop">
            {t("order.keep")}
          </Link>
          <Link className="ds-btn ds-btn-ghost" href="/orders">
            {locale === "ar" ? "كل الطلبات" : "All orders"}
          </Link>
        </div>
      </div>
    </div>
  )
}
