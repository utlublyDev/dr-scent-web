/**
 * Customer-facing state of an order.
 *
 * Medusa keeps two different things apart:
 *   order.status        coarse lifecycle: pending · completed · canceled · archived · requires_action
 *   order.fulfillment_status  what the shopper actually cares about:
 *                       not_fulfilled · partially_fulfilled · fulfilled · partially_shipped ·
 *                       shipped · partially_delivered · delivered · canceled
 *
 * The storefront used to render `status`, so an order the merchant marked **delivered** still said
 * "pending" (status only flips to `completed` once the whole order closes). Everything the shopper
 * sees now derives from the fulfilment state, with `status` used only for cancellation.
 */
export type DeliveryKey =
  | "canceled"
  | "delivered"
  | "partialDelivered"
  | "shipped"
  | "partialShipped"
  | "packed"
  | "processing"

export type OrderLike = {
  status?: string | null
  fulfillment_status?: string | null
  fulfillments?: { shipped_at?: string | null; delivered_at?: string | null; packed_at?: string | null }[] | null
}

export function deliveryKey(order: OrderLike): DeliveryKey {
  const status = (order.status ?? "").toLowerCase()
  const f = (order.fulfillment_status ?? "").toLowerCase()

  if (status === "canceled" || status === "cancelled" || f === "canceled") return "canceled"
  if (f === "delivered") return "delivered"
  if (f === "partially_delivered") return "partialDelivered"
  if (f === "shipped") return "shipped"
  if (f === "partially_shipped") return "partialShipped"
  if (f === "fulfilled" || f === "partially_fulfilled") return "packed"
  return "processing"
}

const LABELS: Record<DeliveryKey, { en: string; ar: string }> = {
  canceled: { en: "Canceled", ar: "ملغى" },
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  partialDelivered: { en: "Partially delivered", ar: "تم توصيل جزء" },
  shipped: { en: "Shipped", ar: "تم الشحن" },
  partialShipped: { en: "Partially shipped", ar: "تم شحن جزء" },
  packed: { en: "Packed", ar: "تم التجهيز" },
  processing: { en: "Processing", ar: "قيد المعالجة" },
}

export function deliveryLabel(key: DeliveryKey, ar: boolean) {
  return ar ? LABELS[key].ar : LABELS[key].en
}

export function deliveryBadge(key: DeliveryKey) {
  if (key === "delivered") return "ds-badge-green"
  if (key === "canceled") return "ds-badge-red"
  if (key === "shipped" || key === "partialShipped" || key === "partialDelivered") return "ds-badge-gold"
  return "ds-badge-amber"
}

/** The timestamps a shopper wants, in the order they happened. */
export function deliveryTimeline(order: OrderLike) {
  const stamps = (order.fulfillments ?? []).flatMap((f) => [f.shipped_at, f.delivered_at, f.packed_at])
  const earliest = (pick: (f: NonNullable<OrderLike["fulfillments"]>[number]) => string | null | undefined) => {
    const all = (order.fulfillments ?? []).map(pick).filter((v): v is string => Boolean(v)).sort()
    return all[0] ?? null
  }
  const packed = earliest((f) => f.packed_at)
  const shipped = earliest((f) => f.shipped_at)
  const delivered = earliest((f) => f.delivered_at)
  return { packed, shipped, delivered, count: stamps.length }
}
