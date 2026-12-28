import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getCustomer } from "@/lib/auth"
import { getOrderForViewer } from "@/lib/orders"
import { getLocale, translator } from "@/lib/i18n"
import { titlesForHandles } from "@/lib/catalog"
import { artFor } from "@/components/ProductStage"
import { deliveryBadge, deliveryKey, deliveryLabel, deliveryTimeline } from "@/lib/order-state"
import { ReviewOrderButton } from "@/components/ReviewOrderButton"
import { invoiceNumber, paymentState, providerLabel } from "@/lib/invoice"

// live commerce data — never prerender (Next 16 cacheComponents)
export const instant = false

type OrderItem = {
  id: string
  product_id?: string | null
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
  fulfillment_status?: string | null
  payment_status?: string | null
  fulfillments?: { packed_at?: string | null; shipped_at?: string | null; delivered_at?: string | null }[] | null
  payment_collections?:
    | {
        status?: string | null
        amount?: number | null
        payments?: { amount?: number | null; provider_id?: string | null; captured_at?: string | null }[] | null
      }[]
    | null
  item_subtotal?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  total?: number | null
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const locale = await getLocale()
  const t = translator(locale)

  /* Account-only: an order is never shown to a visitor who is not signed in. Guests are sent to
     sign in (and brought back here); the order is then readable only when it belongs to that
     account — customer_id match, or a guest order carrying the signed-in email. `getOrderForViewer`
     returns null for guests and for anyone else's order, which the page turns into a 404. */
  const customer = await getCustomer()
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(`/order/${id}`)}`)

  const order = await getOrderForViewer<Order>(
    id,
    "*fulfillments,*payment_collections,*payment_collections.payments,*shipping_methods,*items"
  )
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

  const payState = paymentState(order)
  const payLabel =
    payState === "paid"
      ? locale === "ar"
        ? "مدفوع"
        : "Paid"
      : payState === "authorized"
        ? locale === "ar"
          ? "مُصرّح (لم يُحصّل)"
          : "Authorized (not captured)"
        : payState === "void"
          ? locale === "ar"
            ? "ملغى"
            : "Void"
          : locale === "ar"
            ? "قيد الدفع"
            : "Awaiting payment"

  const state = deliveryKey(order)
  /** Delivered, or partly delivered — either way the shopper has the goods in hand. */
  const canReview = state === "delivered" || state === "partialDelivered"
  const timeline = deliveryTimeline(order)
  const stamp = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString(locale === "ar" ? "ar-AE" : "en-AE", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : null

  const address = order.shipping_address
  const shipLabel =
    order.shipping_methods?.[0]?.name ?? (locale === "ar" ? "توصيل قياسي" : "Standard delivery")

  /* Line items carry the title snapshot from when they were written, which is the source language.
     In Arabic the catalogue's current-language title is overlaid for display only. */
  const orderHandles = [
    ...new Set((order.items ?? []).map((i) => i.product_handle ?? "").filter(Boolean)),
  ]
  const orderTitles = locale === "ar" && orderHandles.length ? await titlesForHandles(orderHandles) : {}

  return (
    <div className="ds-wrap ds-order-page">
      <div className="ds-order-card" data-reveal-single="">
        <div className="ds-order-tick" aria-hidden="true">
          ✓
        </div>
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
            const title = (item.product_handle ? orderTitles[item.product_handle] : "") || item.product_title || item.title || ""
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
                  {/* Reviews are earned, not given: the button only exists once this order reads
                      as delivered, and the backend re-checks that before writing the row. */}
                  {canReview && item.product_id && item.product_handle ? (
                    <ReviewOrderButton
                      productId={item.product_id}
                      productHandle={item.product_handle}
                      productTitle={title}
                      orderId={order.id}
                      orderEmail={order.email ?? null}
                      copy={{
                        btn: t("review.orderBtn"),
                        title: t("review.orderTitle"),
                        note: t("review.orderNote"),
                        rating: t("review.rating"),
                        headline: t("review.title"),
                        body: t("review.body"),
                        submit: t("review.submit"),
                        thanks: t("review.orderThanks"),
                        already: t("review.orderAlready"),
                        error: t("review.orderError"),
                      }}
                    />
                  ) : null}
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

        {(timeline.shipped || timeline.delivered) && (
          <ol className="ds-timeline">
            <li className="ds-done">
              <span className="ds-tl-dot" aria-hidden="true" />
              <b>{locale === "ar" ? "تم الطلب" : "Ordered"}</b>
              <small>{stamp(order.created_at ?? null)}</small>
            </li>
            {timeline.packed && (
              <li className="ds-done">
                <span className="ds-tl-dot" aria-hidden="true" />
                <b>{locale === "ar" ? "تم التجهيز" : "Packed"}</b>
                <small>{stamp(timeline.packed)}</small>
              </li>
            )}
            {timeline.shipped && (
              <li className="ds-done">
                <span className="ds-tl-dot" aria-hidden="true" />
                <b>{locale === "ar" ? "تم الشحن" : "Shipped"}</b>
                <small>{stamp(timeline.shipped)}</small>
              </li>
            )}
            {timeline.delivered && (
              <li className="ds-done">
                <span className="ds-tl-dot" aria-hidden="true" />
                <b>{locale === "ar" ? "تم التوصيل" : "Delivered"}</b>
                <small>{stamp(timeline.delivered)}</small>
              </li>
            )}
          </ol>
        )}

        <div className="ds-order-meta">
          <div>
            <span className="ds-meta-label">{locale === "ar" ? "التوصيل إلى" : "Delivering to"}</span>
            <p>
              {[address?.first_name, address?.last_name].filter(Boolean).join(" ") || "—"}
              <br />
              {address?.address_1 ?? ""}
              {address?.city ? `, ${address.city}` : ""}
              {address?.country_code ? ` · ${address.country_code.toUpperCase()}` : ""}
            </p>
          </div>
          <div>
            <span className="ds-meta-label">{locale === "ar" ? "الحالة" : "Status"}</span>
            <p>
              <span className={`ds-badge ${deliveryBadge(state)}`}>{deliveryLabel(state, locale === "ar")}</span>
            </p>
            <p className="ds-muted">{order.email ?? ""}</p>
          </div>
          <div>
            <span className="ds-meta-label">{locale === "ar" ? "الدفع" : "Payment"}</span>
            <p>
              <b>{payLabel}</b>
              <br />
              <span className="ds-muted">
                {providerLabel((order.payment_collections ?? [])[0]?.payments?.[0]?.provider_id, locale === "ar")}
              </span>
            </p>
            <p className="ds-muted">
              {paymentState(order) === "paid"
                ? locale === "ar"
                  ? "المبلغ مسدد بالكامل"
                  : "Paid in full"
                : `${locale === "ar" ? "مُصرّح بمبلغ" : "Authorized"} ${fmt((order.payment_collections ?? [])[0]?.amount ?? order.total)}`}
            </p>
          </div>
        </div>

        <div className="ds-order-actions">
          <Link className="ds-btn ds-btn-gold" href={`/order/${order.id}/invoice`}>
            {locale === "ar" ? "الفاتورة" : "Invoice"} · {invoiceNumber(order)}
          </Link>
          <Link className="ds-btn ds-btn-ghost" href="/shop">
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
