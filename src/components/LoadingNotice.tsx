import { getLocale, translator } from "@/lib/i18n"

/**
 * Screen-reader label for a route skeleton. route-level `loading.tsx` files are rendered on the
 * server, so the label can follow the visitor's language instead of announcing "Loading the
 * catalogue…" to an Arabic shopper.
 */
export async function LoadingNotice({
  k,
}: {
  k:
    | "misc.loading"
    | "misc.loadingCart"
    | "misc.loadingAccount"
    | "misc.loadingCatalogue"
    | "misc.loadingOrders"
    | "misc.loadingProduct"
}) {
  const t = translator(await getLocale())
  return <span className="ds-sr-only">{t(k)}</span>
}
