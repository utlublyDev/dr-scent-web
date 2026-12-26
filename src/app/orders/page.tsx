import Link from "next/link"
import type { Metadata } from "next"
import { getLocale, translator } from "@/lib/i18n"
import { claimOrder, getDeviceOrders } from "@/lib/orders"
import { deliveryBadge, deliveryKey, deliveryLabel } from "@/lib/order-state"

export const instant = false

export const metadata: Metadata = { title: "Your orders — Dr. Scent" }



export default async function OrdersPage() {
  const [locale, orders] = await Promise.all([getLocale(), getDeviceOrders()])
  const t = translator(locale)
  const ar = locale === "ar"

  const money = (n: number, currency: string) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 3,
    }).format(n)

  const when = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(ar ? "ar-AE" : "en-AE", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—"

  return (
    <div className="ds-wrap ds-orders-page">
      <div className="ds-cart-head">
        <div>
          <p className="ds-eyebrow">{ar ? "حسابي" : "Account"}</p>
          <h1>{ar ? "طلباتك" : "Your orders"}</h1>
          <p className="ds-muted">
            {orders.length
              ? ar
                ? `${orders.length} ${orders.length === 1 ? "طلب" : "طلبات"}`
                : `${orders.length} ${orders.length === 1 ? "order" : "orders"}`
              : ar
                ? "لا طلبات على هذا الجهاز بعد"
                : "No orders on this device yet"}
          </p>
        </div>
        <Link className="ds-link-btn" href="/shop">
          <span aria-hidden="true">←</span> {t("cart.continue")}
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="ds-empty ds-empty-wide ds-cart-empty" data-reveal-single="">
          <div className="ds-big" aria-hidden="true">
            ⌾
          </div>
          <h4>{ar ? "لا طلبات بعد" : "No orders yet"}</h4>
          <p>
            {ar
              ? "بعد إتمام أي طلب سيظهر هنا مع حالته وإجماليه. الطلبات من جهاز آخر يمكن إضافتها بالرقم أدناه."
              : "Once you complete a checkout it will appear here with its status and total. Orders placed on another device can be added by id below."}
          </p>
          <Link className="ds-btn ds-btn-gold" href="/shop">
            {t("drawer.browse")}
          </Link>
        </div>
      ) : (
        <ul className="ds-order-list" data-reveal-group="">
          {orders.map((o) => (
            <li key={o.id} className="ds-order-row" data-reveal="">
              <div className="ds-order-row-main">
                <b>
                  <Link href={`/order/${o.id}`}>
                    {ar ? "طلب" : "Order"} #{o.displayId}
                  </Link>
                </b>
                <small>
                  {when(o.createdAt)} · {o.items} {o.items === 1 ? t("cart.unitOne") : t("cart.units")}
                </small>
              </div>
              <span
                className={`ds-badge ${deliveryBadge(
                  deliveryKey({ status: o.status, fulfillment_status: o.fulfillmentStatus })
                )}`}
              >
                {deliveryLabel(deliveryKey({ status: o.status, fulfillment_status: o.fulfillmentStatus }), ar)}
              </span>
              <b className="ds-order-row-total">{money(o.total, o.currency)}</b>
              <Link className="ds-btn ds-btn-ghost ds-order-row-btn" href={`/order/${o.id}`}>
                {ar ? "عرض" : "View"}
              </Link>
              <Link className="ds-inv-link" href={`/order/${o.id}/invoice`}>
                {ar ? "الفاتورة" : "Invoice"}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="ds-claim" aria-labelledby="claim-head">
        <p className="ds-eyebrow">{ar ? "طلب من جهاز آخر" : "Order from another device"}</p>
        <h2 id="claim-head">{ar ? "أضف طلباً إلى هذه القائمة" : "Add an order to this list"}</h2>
        <p className="ds-muted">
          {ar
            ? "الصق رقم الطلب (من رابط التأكيد) والبريد المستخدم في الشراء."
            : "Paste the order id from your confirmation link, plus the email used at checkout."}
        </p>
        <form action={claimOrder} className="ds-claim-form">
          <label className="ds-field">
            <span>{ar ? "رقم الطلب" : "Order id"}</span>
            <input className="ds-input" name="order_id" placeholder="order_01…" required />
          </label>
          <label className="ds-field">
            <span>{t("cart.email")}</span>
            <input className="ds-input" name="email" type="email" placeholder="you@example.com" required />
          </label>
          <button className="ds-btn ds-btn-gold" type="submit">
            {ar ? "إضافة الطلب" : "Add order"}
          </button>
        </form>
      </section>
    </div>
  )
}
