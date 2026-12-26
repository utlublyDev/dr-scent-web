/**
 * Domain types for what this storefront actually consumes from the Medusa Store API.
 * Narrow on purpose: if a field is not listed here, this app does not depend on it.
 */

export type Region = {
  id: string
  name: string
  currency_code: string
  countries?: { iso_2: string; display_name?: string }[]
}

export type CalculatedPrice = {
  calculated_amount?: number | null
  original_amount?: number | null
  currency_code?: string
}

export type VariantOption = { id?: string; value: string; option_id?: string }

export type Variant = {
  id: string
  title?: string | null
  sku?: string | null
  calculated_price?: CalculatedPrice | null
  options?: VariantOption[]
  inventory_quantity?: number | null
  allow_backorder?: boolean | null
  manage_inventory?: boolean | null
}

export type Product = {
  id: string
  title: string
  handle: string
  subtitle?: string | null
  description?: string | null
  collection?: { title?: string | null } | null
  thumbnail?: string | null
  images?: { id: string; url: string }[]
  variants?: Variant[]
}

export type CartItem = {
  id: string
  thumbnail?: string | null
  title?: string | null
  product_title?: string | null
  variant_title?: string | null
  variant?: { title?: string | null } | null
  product?: { id?: string; handle?: string; title?: string } | null
  /** Medusa denormalises the handle onto the line item — no product expansion needed */
  product_handle?: string | null
  metadata?: Record<string, unknown> | null
  quantity: number
  unit_price?: number | null
}

export type Cart = {
  id: string
  currency_code?: string | null
  items?: CartItem[]
  item_subtotal?: number | null
  subtotal?: number | null
  total?: number | null
}

export type OrderItem = {
  id: string
  title?: string | null
  product_title?: string | null
  quantity: number
  unit_price?: number | null
}

export type Order = {
  id: string
  display_id?: number | null
  currency_code?: string | null
  status?: string | null
  total?: number | null
  items?: OrderItem[]
}
