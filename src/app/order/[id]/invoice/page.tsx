import Link from "next/link"
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { getCustomer } from "@/lib/auth"
import { getOrderForViewer } from "@/lib/orders"
import { getLocale } from "@/lib/i18n"
import { PrintButton } from "@/components/PrintButton"
import {
  SELLER,
  amountDue,
  invoiceNumber,
  paymentState,
  providerLabel,
  type InvoiceOrder,
} from "@/lib/invoice"

export const instant = false
export const metadata: Metadata = { title: "Invoice — Dr. Scent" }

const STAMP: Record<string, { en: string; ar: string }> = {
  paid: { en: "PAID", ar: "مدفوعة" },
  authorized: { en: "AUTHORIZED", ar: "مُصرّح بها" },
  pending: { en: "UNPAID", ar: "غير مدفوعة" },
  void: { en: "VOID", ar: "ملغاة" },
  refunded: { en: "REFUNDED", ar: "مستردة" },
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const locale = await getLocale()
  const ar = locale === "ar"

  // Account-only, exactly like the order page: a guest is sent to sign in first.
  const customer = await getCustomer()
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(`/order/${id}/invoice`)}`)

  const order = await getOrderForViewer<InvoiceOrder>(
    id,
    "*payment_collections,*payment_collections.payments,*shipping_methods,*items"
  )
  if (!order) notFound()

  const currency = (order.currency_code ?? "aed").toUpperCase()
  const money = (n: number | null | undefined) =>
    new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency,
      maximumFractionDigits: (n ?? 0) % 1 === 0 ? 0 : 3,
    }).format(n ?? 0)

  const state = paymentState(order)
  const due = amountDue(order)
  const issued = order.created_at ? new Date(order.created_at) : new Date()
  const when = (d: Date) =>
    d.toLocaleDateString(ar ? "ar-AE" : "en-AE", { day: "2-digit", month: "short", year: "numeric" })
  const addr = order.shipping_address
  const payment = (order.payment_collections ?? [])[0]
  const provider = providerLabel((payment?.payments ?? [])[0]?.provider_id, ar)
  const taxTotal = order.tax_total ?? 0

  return (
    <div className="ds-invoice-page">
      <div className="ds-invoice-toolbar ds-no-print">
        <Link className="ds-link-btn" href={`/order/${order.id}`}>
          <span aria-hidden="true">←</span> {ar ? "العودة إلى الطلب" : "Back to the order"}
        </Link>
        <PrintButton label={ar ? "تنزيل الفاتورة (PDF)" : "Download invoice (PDF)"} />
      </div>

      <article className="ds-invoice" dir={ar ? "rtl" : "ltr"}>
        <header className="ds-invoice-head">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="ds-invoice-logo"
              src="/brand/dr-scent-logo-ink.svg"
              alt="Dr. Scent — Breeze of Joy"
              width={150}
              height={137}
            />
            <p className="ds-invoice-seller">
              {SELLER.name}
              <br />
              {SELLER.address}
              <br />
              {SELLER.email}
              {SELLER.phone ? ` · ${SELLER.phone}` : ""}
            </p>
            <p className="ds-invoice-trn">
              {SELLER.trn ? `TRN ${SELLER.trn}` : ar ? "الرقم الضريبي: غير مُعدّ" : "TRN: not configured"}
            </p>
          </div>
          <div className="ds-invoice-meta">
            <h1>{ar ? "فاتورة ضريبية" : "Tax Invoice"}</h1>
            <dl>
              <div>
                <dt>{ar ? "رقم الفاتورة" : "Invoice no."}</dt>
                <dd>{invoiceNumber(order)}</dd>
              </div>
              <div>
                <dt>{ar ? "تاريخ الإصدار" : "Issued"}</dt>
                <dd>{when(issued)}</dd>
              </div>
              <div>
                <dt>{ar ? "رقم الطلب" : "Order"}</dt>
                <dd>#{order.display_id ?? order.id}</dd>
              </div>
              <div>
                <dt>{ar ? "السوق" : "Market"}</dt>
                <dd>{currency}</dd>
              </div>
            </dl>
          </div>
        </header>

        <section className="ds-invoice-parties">
          <div>
            <h2>{ar ? "إلى" : "Billed to"}</h2>
            <p>
              {[addr?.first_name, addr?.last_name].filter(Boolean).join(" ") || "—"}
              {addr?.company ? <>, {addr.company}</> : null}
              <br />
              {[addr?.address_1, addr?.address_2].filter(Boolean).join(", ")}
              <br />
              {[addr?.city, addr?.postal_code, addr?.country_code?.toUpperCase()].filter(Boolean).join(" · ")}
              <br />
              {order.email}
            </p>
          </div>
          <div>
            <h2>{ar ? "الدفع" : "Payment"}</h2>
            <p className={`ds-invoice-stamp ds-stamp-${state}`}>{STAMP[state][ar ? "ar" : "en"]}</p>
            <p>
              {provider}
              <br />
              {ar ? "الحالة" : "Status"}: <b>{STAMP[state][ar ? "ar" : "en"]}</b>
              <br />
              {ar ? "المبلغ المطلوب" : "Amount due"}: <b>{money(due)}</b>
            </p>
          </div>
        </section>

        <table className="ds-invoice-table">
          <thead>
            <tr>
              <th>{ar ? "الوصف" : "Description"}</th>
              <th>{ar ? "الكمية" : "Qty"}</th>
              <th>{ar ? "سعر الوحدة" : "Unit"}</th>
              <th>{ar ? "المجموع" : "Amount"}</th>
            </tr>
          </thead>
          <tbody>
            {(order.items ?? []).map((item) => (
              <tr key={item.id}>
                <td>
                  <b>{item.product_title ?? item.title}</b>
                  {item.variant_title ? <small>{item.variant_title}</small> : null}
                </td>
                <td>{item.quantity}</td>
                <td>{money(item.unit_price)}</td>
                <td>{money(item.total ?? (item.unit_price ?? 0) * item.quantity)}</td>
              </tr>
            ))}
            {(order.shipping_methods ?? []).map((m, i) => (
              <tr key={`ship-${i}`}>
                <td>
                  <b>{m.name ?? "Delivery"}</b>
                </td>
                <td>1</td>
                <td>{money(m.amount)}</td>
                <td>{money(m.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ds-invoice-totals">
          <div>
            <span>{ar ? "المجموع الفرعي" : "Subtotal"}</span>
            <b>{money(order.item_subtotal)}</b>
          </div>
          {Boolean(order.discount_total) && (
            <div>
              <span>{ar ? "الخصم" : "Discount"}</span>
              <b>−{money(order.discount_total)}</b>
            </div>
          )}
          <div>
            <span>{ar ? "التوصيل" : "Delivery"}</span>
            <b>{money(order.shipping_total)}</b>
          </div>
          <div>
            <span>{ar ? "ضريبة القيمة المضافة" : "VAT"}</span>
            <b>{money(taxTotal)}</b>
          </div>
          <div className="ds-invoice-grand">
            <span>{ar ? "الإجمالي" : "Total"}</span>
            <b>{money(order.total)}</b>
          </div>
          <div className="ds-invoice-grand ds-invoice-due">
            <span>{ar ? "المدفوع" : "Paid"}</span>
            <b>{money((order.total ?? 0) - due)}</b>
          </div>
        </div>

        {taxTotal === 0 && (
          <p className="ds-invoice-note">
            {ar
              ? "لم يتم إعداد نسبة ضريبة القيمة المضافة لهذا السوق بعد، لذلك لم تُحتسب ضريبة على هذا الطلب."
              : "No VAT rate is configured for this market yet, so no tax was charged on this order."}
          </p>
        )}

        <footer className="ds-invoice-foot">
          <p>
            {ar
              ? "هذه فاتورة إلكترونية صادرة عن نظام الطلبات. تُحتسب الأسعار بعملة السوق المختار."
              : "This is an electronically issued invoice, generated from the order record itself. Amounts are in the market currency shown above."}
          </p>
          <p>
            {SELLER.website} · {SELLER.email}
          </p>
        </footer>
      </article>
    </div>
  )
}
