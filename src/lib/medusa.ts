import Medusa from "@medusajs/js-sdk"

/**
 * Server-side Medusa client. All storefront calls go through Server Components / Server Actions,
 * so the browser never needs CORS to the backend (and the publishable key stays out of client JS
 * bundles even though it is public by design).
 */
export const medusa = new Medusa({
  baseUrl: process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})

export const BACKEND = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"
