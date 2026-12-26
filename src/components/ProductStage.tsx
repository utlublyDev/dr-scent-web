import artManifest from "@/lib/product-art.json"

type Art = { art?: string | null; photo?: string | null }

const manifest = artManifest as Record<string, Art>

/**
 * Product media for the dark stage.
 *
 * The catalogue photography is shot on a light studio sweep. The build step (tools/cutout.py)
 * removes that sweep so the bottle itself can sit on the card's shadow-free stage, exactly like the
 * design mockup's product art. Promotional compositions (bundles, gift sets) cannot be cut out, so
 * those keep their photograph and are presented as a full-bleed tile instead of pretending.
 */
export function ProductStage({
  handle,
  fallback,
  alt,
  className = "",
  priority = false,
}: {
  handle: string
  /** Catalogue image, used when the build step had nothing for this product. */
  fallback?: string | null
  alt: string
  className?: string
  priority?: boolean
}) {
  const entry = manifest[handle]
  const cut = entry?.art ?? null
  const photo = entry?.photo ?? (cut ? null : fallback ?? null)

  if (cut) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cut}
        alt={alt}
        className={`ds-art-img ${className}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
    )
  }

  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={alt}
        className={`ds-art-photo ${className}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
    )
  }

  return (
    <span className="ds-art-missing" aria-hidden="true">
      <span>DR. SCENT</span>
    </span>
  )
}

export function hasCutout(handle: string) {
  return Boolean(manifest[handle]?.art)
}

/** Art URLs for a product, for places that render their own markup (cart drawer, checkout). */
export function artFor(handle: string) {
  const entry = manifest[handle] as Art | undefined
  return {
    art: entry?.art ?? null,
    photo: entry?.photo ?? null,
    /** local 200px square crop — cart/checkout rows never hotlink the shop CDN */
    thumb: (entry as { thumb?: string } | undefined)?.thumb ?? null,
  }
}
