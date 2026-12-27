"use client"

import Link from "next/link"
import { useState } from "react"
import { Stars } from "./ProductCard"

/**
 * The mockup's hero stage: a dark rounded frame holding the featured diffuser, a stock chip, an
 * inset of the oil currently being diffused, the product line pinned to the bottom, and the
 * "now scenting" pill that switches between real aroma oils from the catalogue.
 *
 * Every value is catalogue data — the dots swap between three actual oils, and the inset, the
 * label and the link all follow the selected product. No invented "device status".
 */
export type SpotItem = {
  handle: string
  title: string
  price: string
  tabby: string | null
  art: string | null
  photo: string | null
  rating?: { average: number; count: number }
  dot: string
}

export function HeroSpotlight({
  featured,
  oils,
  chip,
  caption,
  copy,
  reviewsLabel,
  plate,
}: {
  featured: SpotItem
  oils: SpotItem[]
  chip: { title: string; sub: string } | null
  caption: string
  copy: { nowScenting: string; view: string }
  reviewsLabel: string
  /** true when the featured record has a studio plate colour — the stage is drawn as photo + band */
  plate: string | null
}) {
  const [active, setActive] = useState(0)
  const oil = oils[active] ?? featured
  const current = active === 0 ? featured : oil
  const inset = oils.length ? oil.art ?? oil.photo : null
  const dots = oils.length ? oils : [featured]

  return (
    <div className="ds-hero-visual">
      <div className={`ds-hero-stage ${plate ? "ds-hero-stage-plate" : ""}`}>
        <div className="ds-hero-photo">
          {featured.photo || featured.art ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={featured.photo ? "ds-hero-shot" : "ds-art-img"}
              src={(featured.photo ?? featured.art) as string}
              alt={featured.title}
              fetchPriority="high"
            />
          ) : (
            <span className="ds-art-missing" aria-hidden="true">
              <span>DR. SCENT</span>
            </span>
          )}
        </div>

        {chip && (
          <div className="ds-float-chip ds-fc1">
            <span>{chip.title}</span>
            <small>{chip.sub}</small>
          </div>
        )}

        {inset && (
          <div className="ds-hero-inset" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={inset} alt="" />
          </div>
        )}

        <div className="ds-hero-overlay">
          <div>
            <h3>{featured.title}</h3>
            {featured.rating && featured.rating.count > 0 && (
              <Stars value={featured.rating.average} count={featured.rating.count} reviewsLabel={reviewsLabel} />
            )}
            <p className="ds-hero-price">{featured.price}</p>
            {featured.tabby && (
              <p className="ds-sub-note">
                <bdi>{featured.tabby}</bdi>
              </p>
            )}
          </div>
          <span className="ds-hero-caption">{caption}</span>
        </div>

        <div className="ds-hero-scentbar">
          <span className="ds-hero-scent-name">
            <small>{copy.nowScenting}</small>
            <b>{current.title}</b>
          </span>

          <div className="ds-hero-dots" role="group" aria-label={copy.nowScenting}>
            {dots.map((o, i) => (
              <button
                key={o.handle}
                type="button"
                className={`ds-scent-dot ${active === i ? "ds-active" : ""}`}
                style={{ background: o.dot }}
                aria-label={o.title}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              />
            ))}
          </div>

          <Link className="ds-hero-view" href={`/product/${current.handle}`}>
            {copy.view}
          </Link>
        </div>
      </div>
    </div>
  )
}
