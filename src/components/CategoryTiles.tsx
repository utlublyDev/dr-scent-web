import artManifest from "@/lib/product-art.json"
import Link from "next/link"

type Art = { art?: string | null; photo?: string | null; bg?: number[] }

const manifest = artManifest as unknown as Record<string, Art>

/**
 * The mockup's category tiles: three tall cards, the middle one dropped, a cream pill for the
 * kicker, a serif name, one supporting line and a gold arrow. The picture is the first real
 * product in that category, cut out on the plate colour the build step recorded for it.
 */
export function CategoryTiles({
  items,
}: {
  items: { handle: string; name: string; kicker: string; blurb: string; count: number; productHandle: string; photo: string | null }[]
}) {
  return (
    <div className="ds-tiles" data-reveal-group="">
      {items.map((t) => {
        const entry = manifest[t.productHandle]
        const art = entry?.art ?? null
        const photo = entry?.photo ?? t.photo
        const plate = entry?.bg ? `rgb(${entry.bg[0]}, ${entry.bg[1]}, ${entry.bg[2]})` : "#EDEEF0"
        return (
          <Link className="ds-tile" href={`/shop?cat=${t.handle}`} key={t.handle} data-reveal="">
            <span className="ds-tile-media" style={{ background: plate }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={(art ?? photo ?? "") as string} alt={t.name} loading="lazy" />
            </span>
            <span className="ds-tile-copy">
              <span>
                <small>{t.kicker}</small>
                <b>{t.name}</b>
                <span>
                  {t.blurb} · {t.count}
                </span>
              </span>
              <span className="ds-tile-arrow" aria-hidden="true">
                →
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
