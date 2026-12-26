import Link from "next/link"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getLocale, translator } from "@/lib/i18n"
import { getAccountOrders, getCustomer, signOut } from "@/lib/auth"
import { deliveryBadge, deliveryKey, deliveryLabel } from "@/lib/order-state"

export const instant = false
export const metadata: Metadata = { title: "Your account — Dr. Scent" }

export default async function AccountPage() {
  const [locale, customer] = await Promise.all([getLocale(), getCustomer()])
  if (!customer) redirect("/account/login?next=%2Faccount")

  const orders = (await getAccountOrders()) ?? []
  const t = translator(locale)
  const ar = locale === "ar"
  const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ") || customer.email

  const money = (n: number, currency: string) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: (currency || "aed").toUpperCase(),
      maximumFractionDigits: n % 1 === 0 ? 0 : 3,
    }).format(n)

  const units = orders.reduce(
    (s, o) => s + (o.items ?? []).reduce((n, i) => n + (i.quantity ?? 1), 0),
    0
  )
  const spent = orders.reduce((s, o) => s + (o.total ?? 0), 0)

  return (
    <div className="ds-wrap ds-account-page">
      <div className="ds-cart-head">
        <div>
          <p className="ds-eyebrow">{ar ? "حسابي" : "Account"}</p>
          <h1>{name}</h1>
          <p className="ds-muted">
            {customer.email}
            {customer.created_at
              ? ` · ${ar ? "عضو منذ" : "Member since"} ${new Date(customer.created_at).toLocaleDateString(
                  ar ? "ar-AE" : "en-AE",
                  { month: "long", year: "numeric" }
                )}`
              : ""}
          </p>
        </div>
        <form action={signOut}>
          <button className="ds-link-btn" type="submit">
            {ar ? "تسجيل الخروج" : "Sign out"}
          </button>
        </form>
      </div>

      <div className="ds-account-stats" data-reveal-group="">
        <div className="ds-stat" data-reveal="">
          <b>{orders.length}</b>
          <span>{ar ? (orders.length === 1 ? "طلب" : "طلبات") : orders.length === 1 ? "Order" : "Orders"}</span>
        </div>
        <div className="ds-stat" data-reveal="">
          <b>{units}</b>
          <span>
            {ar ? (units === 1 ? "قطعة" : "قطع") : units === 1 ? "Item bought" : "Items bought"}
          </span>
        </div>
        <div className="ds-stat" data-reveal="">
          <b>{orders.length ? money(spent, orders[0]?.currency_code ?? "aed") : "—"}</b>
          <span>{ar ? "إجمالي المشتريات" : "Lifetime value"}</span>
        </div>
      </div>

      <section className="ds-account-block">
        <div className="ds-sec-head" style={{ marginBlockEnd: 12 }}>
          <h2 style={{ fontSize: 20 }}>{ar ? "طلباتك" : "Your orders"}</h2>
          <Link className="ds-link-btn" href="/orders">
            {ar ? "كل الطلبات" : "All orders"} <span aria-hidden="true">→</span>
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="ds-empty ds-empty-wide">
            <div className="ds-big" aria-hidden="true">
              ⌾
            </div>
            <h4>{ar ? "لا طلبات على هذا الحساب بعد" : "No orders on this account yet"}</h4>
            <p>
              {ar
                ? "أي طلب تُتمّه وأنت مسجّل الدخول سيظهر هنا مباشرة."
                : "Anything you check out while signed in lands here automatically."}
            </p>
            <Link className="ds-btn ds-btn-gold" href="/shop">
              {t("drawer.browse")}
            </Link>
          </div>
        ) : (
          <ul className="ds-order-list">
            {orders.map((o) => (
              <li className="ds-order-row" key={o.id}>
                <div className="ds-order-row-main">
                  <b>
                    <Link href={`/order/${o.id}`}>
                      {ar ? "طلب" : "Order"} #{o.display_id ?? o.id}
                    </Link>
                  </b>
                  <small>
                    {o.created_at
                      ? new Date(o.created_at).toLocaleDateString(ar ? "ar-AE" : "en-AE", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}{" "}
                    · {(o.items ?? []).reduce((n, i) => n + (i.quantity ?? 1), 0)}{" "}
                    {ar
                      ? (o.items ?? []).reduce((n, i) => n + (i.quantity ?? 1), 0) === 1
                        ? "قطعة"
                        : "قطع"
                      : (o.items ?? []).reduce((n, i) => n + (i.quantity ?? 1), 0) === 1
                        ? "item"
                        : "items"}
                  </small>
                </div>
                <span className={`ds-badge ${deliveryBadge(deliveryKey(o))}`}>
                  {deliveryLabel(deliveryKey(o), ar)}
                </span>
                <b className="ds-order-row-total">{money(o.total ?? 0, o.currency_code ?? "aed")}</b>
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
      </section>

      <div className="ds-account-links" data-reveal-group="">
        <Link className="ds-account-link" href="/wishlist" data-reveal="">
          <b>{t("nav.wishlist")}</b>
          <small>{ar ? "المنتجات التي حفظتها" : "Products you saved"}</small>
        </Link>
        <Link className="ds-account-link" href="/device" data-reveal="">
          <b>{t("nav.device")}</b>
          <small>{ar ? "الأجهزة المقترنة" : "Paired diffusers"}</small>
        </Link>
        <Link className="ds-account-link" href="/loyalty" data-reveal="">
          <b>{t("nav.loyalty")}</b>
          <small>{ar ? "النقاط والمكافآت" : "Points and rewards"}</small>
        </Link>
        <Link className="ds-account-link" href="/cart" data-reveal="">
          <b>{t("nav.cart")}</b>
          <small>{ar ? "أكمل ما بدأته" : "Pick up where you left off"}</small>
        </Link>
      </div>
    </div>
  )
}
