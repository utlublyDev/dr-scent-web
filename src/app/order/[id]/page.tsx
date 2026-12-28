import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getCustomer } from "@/lib/auth"
import { getOrderForViewer } from "@/lib/orders"
import { getLocale, translator } from "@/lib/i18n"
import { titlesForHandles } from "@/lib/catalog"
import { artFor } from "@/components/ProductStage"
import { deliveryBadge, deliveryKey, deliveryLabel, deliveryTimeline } from "@/lib/order-state"
import { etaLabel, getDeliveryPolicy } from "@/lib/policy"
import { ReviewOrderButton } from "@/components/ReviewOrderButton"
import { invoiceNumber, paymentState } from "@/lib/invoice"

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
  updated_at?: string | null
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

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ placed?: string }>
}) {
  const [{ id }, { placed: placedFlag }] = await Promise.all([params, searchParams])
  const fresh = placedFlag === "1"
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

  /* ------------------------------------------------------------- status panel
     The shopper's question on this page is "where is my order?" — the old layout only drew a
     timeline once something had shipped, so a pending order showed nothing but a tiny badge.
     Now every order gets a status panel: headline + hint, a 4-step tracker (Ordered → Packed →
     Shipped → Delivered, each with its timestamp or its current/later state), payment (COD
     pay-on-delivery amount, paid, authorized, void), delivery method + ETA from region policy,
     and when it was placed / last updated. */
  const ar = locale === "ar"
  const policy = await getDeliveryPolicy({ currency_code: currency }, locale)
  const eta = etaLabel(policy, locale)
  const STEPS = [
    { key: "ordered", en: "Ordered", ar: "تم الطلب", at: order.created_at ?? null, done: true },
    {
      key: "packed",
      en: "Packed",
      ar: "تم التجهيز",
      at: timeline.packed,
      done: Boolean(timeline.packed) || ["packed", "shipped", "partialShipped", "delivered", "partialDelivered"].includes(state),
    },
    {
      key: "shipped",
      en: "Shipped",
      ar: "تم الشحن",
      at: timeline.shipped,
      done: Boolean(timeline.shipped) || ["shipped", "partialShipped", "delivered", "partialDelivered"].includes(state),
    },
    {
      key: "delivered",
      en: "Delivered",
      ar: "تم التوصيل",
      at: timeline.delivered,
      done: Boolean(timeline.delivered) || ["delivered", "partialDelivered"].includes(state),
    },
  ]
  const currentStep = STEPS.findIndex((s) => !s.done)

  const STATUS_COPY: Record<string, { title: { en: string; ar: string }; hint: { en: string; ar: string } }> = {
    processing: {
      title: { en: "We're preparing your order", ar: "نجهّز طلبك الآن" },
      hint: {
        en: "Our team is picking and packing your items. This page updates as soon as your order ships.",
        ar: "فريقنا يجهّز منتجاتك الآن. تتحدّث هذه الصفحة تلقائياً بمجرد شحن طلبك.",
      },
    },
    packed: {
      title: { en: "Your order is packed", ar: "تم تجهيز طلبك" },
      hint: {
        en: "It is waiting for the courier and will be on its way shortly.",
        ar: "طلبك جاهز وبانتظار مندوب التوصيل، وسينطلق قريباً.",
      },
    },
    shipped: {
      title: { en: "Your order is on the way", ar: "طلبك في الطريق" },
      hint: {
        en: "The courier has your parcel and is heading to your delivery address.",
        ar: "المندوب استلم الشحنة وهو في طريقه إلى عنوان التوصيل.",
      },
    },
    partialShipped: {
      title: { en: "Part of your order has shipped", ar: "تم شحن جزء من طلبك" },
      hint: {
        en: "Some items are on the way; the rest follows in a separate shipment.",
        ar: "بعض المنتجات في الطريق، والباقي يُشحن في شحنة منفصلة.",
      },
    },
    delivered: {
      title: { en: "Delivered", ar: "تم التوصيل" },
      hint: {
        en: "Your order has arrived. You can rate the items below — only delivered orders can be rated.",
        ar: "وصل طلبك. يمكنك تقييم المنتجات أدناه — التقييم متاح للطلبات المُسلَّمة فقط.",
      },
    },
    partialDelivered: {
      title: { en: "Partially delivered", ar: "تم توصيل جزء من طلبك" },
      hint: {
        en: "Some items have arrived; the rest of your order is still on the way.",
        ar: "وصلت بعض المنتجات، وباقي الطلب لا يزال في الطريق.",
      },
    },
    canceled: {
      title: { en: "This order was canceled", ar: "تم إلغاء هذا الطلب" },
      hint: {
        en: "No payment will be collected for a canceled order. If you were charged, contact us with this order number.",
        ar: "لن يُحصَّل أي مبلغ عن طلب ملغى. إذا خُصم مبلغ، تواصل معنا مع رقم الطلب.",
      },
    },
  }
  const statusCopy = STATUS_COPY[state] ?? STATUS_COPY.processing

  /* Payment, in shopper language: COD is "pay on delivery", not "authorized — not captured". */
  const paymentRow = (order.payment_collections ?? [])[0]
  const providerId = paymentRow?.payments?.[0]?.provider_id ?? null
  const isCod = providerId === "pp_system_default"
  const payAmount = paymentRow?.amount ?? order.total ?? 0
  const payTitle =
    payState === "paid"
      ? ar
        ? "مدفوع"
        : "Paid"
      : payState === "void"
        ? ar
          ? "الدفع ملغى"
          : "Payment voided"
        : isCod
          ? ar
            ? "الدفع عند الاستلام"
            : "Cash on delivery"
          : payLabel
  const payNote =
    payState === "paid"
      ? ar
        ? `تم تحصيل ${fmt(payAmount)} بالكامل`
        : `${fmt(payAmount)} paid in full`
      : payState === "void"
        ? ar
          ? "لم يُحصَّل أي مبلغ"
          : "No amount was captured"
        : isCod
          ? ar
            ? `ادفع ${fmt(payAmount)} للمندوب عند وصول الطلب`
            : `Pay ${fmt(payAmount)} to the courier when your order arrives`
          : ar
            ? `مُصرّح بمبلغ ${fmt(payAmount)}`
            : `Authorized ${fmt(payAmount)}`

  const updatedStamp = stamp(order.updated_at ?? null)
  const showUpdated = Boolean(order.updated_at && order.created_at && order.updated_at !== order.created_at)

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
        <h1>{fresh ? (ar ? "شكراً لك." : "Thank you.") : ar ? "تفاصيل الطلب" : "Order details"}</h1>
        <p className="ds-order-lead">
          {ar ? (
            <>
              {fresh ? "" : "الطلب "}
              {fresh ? (
                <>
                  تم تسجيل الطلب <b>#{order.display_id ?? order.id}</b>
                  {placed ? ` بتاريخ ${placed}` : ""}. المخزون محجوز الآن في موقع التنفيذ حتى يشحنه المستودع.
                </>
              ) : (
                <>
                  <b>#{order.display_id ?? order.id}</b>
                  {placed ? ` بتاريخ ${placed}` : ""}. كل تفاصيل حالته أدناه.
                </>
              )}
            </>
          ) : fresh ? (
            <>
              Order <b>#{order.display_id ?? order.id}</b> was placed{placed ? ` on ${placed}` : ""}. Stock is
              reserved at the fulfilling location until the warehouse ships it.
            </>
          ) : (
            <>
              Order <b>#{order.display_id ?? order.id}</b>
              {placed ? `, placed on ${placed}` : ""}. Everything about its status is below.
            </>
          )}
        </p>

        {/* ---- status panel: where is my order ---- */}
        <section className="ds-status" aria-label={ar ? "حالة الطلب" : "Order status"}>
          <div className="ds-status-head">
            <div>
              <span className="ds-meta-label">{ar ? "حالة الطلب" : "Order status"}</span>
              <h2>{ar ? statusCopy.title.ar : statusCopy.title.en}</h2>
              <p>{ar ? statusCopy.hint.ar : statusCopy.hint.en}</p>
            </div>
            <span className={`ds-badge ${deliveryBadge(state)}`}>{deliveryLabel(state, ar)}</span>
          </div>

          {state !== "canceled" && (
            <ol className="ds-steps" aria-label={ar ? "مراحل الطلب" : "Order progress"}>
              {STEPS.map((s, idx) => {
                const cls = s.done ? "ds-step-done" : idx === currentStep ? "ds-step-current" : "ds-step-todo"
                const sub = s.done
                  ? s.at
                    ? stamp(s.at)
                    : ar
                      ? "تم"
                      : "Done"
                  : idx === currentStep
                    ? ar
                      ? "قيد التنفيذ"
                      : "In progress"
                    : ar
                      ? "لاحقاً"
                      : "Upcoming"
                return (
                  <li key={s.key} className={`ds-step ${cls}`}>
                    <span className="ds-step-dot" aria-hidden="true">
                      {s.done ? "✓" : idx + 1}
                    </span>
                    <span className="ds-step-body">
                      <b>{ar ? s.ar : s.en}</b>
                      <small>{sub}</small>
                    </span>
                  </li>
                )
              })}
            </ol>
          )}

          <div className="ds-status-facts">
            <div>
              <span className="ds-meta-label">{ar ? "الدفع" : "Payment"}</span>
              <b>{payTitle}</b>
              <small>{payNote}</small>
            </div>
            <div>
              <span className="ds-meta-label">{ar ? "التوصيل" : "Delivery"}</span>
              <b>{shipLabel}</b>
              <small>
                {state === "delivered" && timeline.delivered
                  ? `${ar ? "وصل" : "Delivered"} ${stamp(timeline.delivered)}`
                  : eta
                    ? `${ar ? "المدة المتوقعة" : "Estimated"} ${eta}`
                    : ar
                      ? "يُحدَّث عند الشحن"
                      : "Updates when it ships"}
              </small>
            </div>
            <div>
              <span className="ds-meta-label">{ar ? "تاريخ الطلب" : "Placed"}</span>
              <b>{placed ?? "—"}</b>
              <small>
                {showUpdated && updatedStamp
                  ? `${ar ? "آخر تحديث" : "Last update"} ${updatedStamp}`
                  : ar
                    ? "لا تحديثات منذ الطلب"
                    : "No updates since placing"}
              </small>
            </div>
          </div>
        </section>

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

        <div className="ds-order-meta">
          <div>
            <span className="ds-meta-label">{ar ? "التوصيل إلى" : "Delivering to"}</span>
            <p>
              {[address?.first_name, address?.last_name].filter(Boolean).join(" ") || "—"}
              <br />
              {address?.address_1 ?? ""}
              {address?.city ? `, ${address.city}` : ""}
              {address?.country_code ? ` · ${address.country_code.toUpperCase()}` : ""}
            </p>
          </div>
          <div>
            <span className="ds-meta-label">{ar ? "التواصل" : "Contact"}</span>
            <p>
              {order.email ?? "—"}
              <br />
              <span className="ds-muted">
                {ar
                  ? "أي تحديث على الطلب يصلك على هذا البريد"
                  : "Order updates are sent to this address"}
              </span>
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
