import Link from "next/link"
import { getActiveRegion } from "@/lib/region"
import {
  countProducts,
  getCategories,
  getGlobalReviews,
  listCategoryRail,
  listProducts,
  listProductsByHandle,
  lowestPrice,
  money,
} from "@/lib/catalog"
import { getLocale, translator } from "@/lib/i18n"
import { getWishlist } from "@/lib/wishlist"
import { ProductCard, Stars } from "@/components/ProductCard"
import { ProductStage } from "@/components/ProductStage"
import { OfferHero } from "@/components/OfferHero"
import { heroOffers } from "@/lib/hero-offers"
import { ShopRoom } from "@/components/ShopRoom"
import { SHOP_ROOMS, shopDeviceHandles } from "@/lib/rooms"
import cutArt from "@/lib/cut-art.json"
import { CategoryTiles } from "@/components/CategoryTiles"
import { Rail } from "@/components/Rail"

export const instant = false

const CATEGORY_AR: Record<string, string> = {
  "aroma-oil": "زيوت عطرية",
  diffuser: "أجهزة تعطير",
  "fabric-spray": "معطرات أقمشة",
  "humidifier-oil": "زيوت مرطبات",
  aerosol: "معطرات جوية",
}


export default async function Home() {
  const [locale, region, wishlist] = await Promise.all([getLocale(), getActiveRegion(), getWishlist()])
  const t = translator(locale)
  const currency = region.currency_code ?? "aed"

  const [products, categories, reviews] = await Promise.all([
    listProducts(region.id, { limit: 16 }),
    getCategories(),
    getGlobalReviews(),
  ])

  // Real category records drive the tiles and the scent-dot list.
  const tileHandles = ["diffuser", "aroma-oil", "fabric-spray"]
  const tileCats = tileHandles
    .map((h) => categories.find((c) => c.handle === h))
    .filter((c): c is (typeof categories)[number] => Boolean(c))

  const [heroCat, ...tileRest] = await Promise.all([
    (async () => {
      const diff = categories.find((c) => c.handle === "diffuser")
      if (!diff) return { first: null as (typeof products)[number] | null, count: 0 }
      const [first, count] = await Promise.all([
        listProducts(region.id, { categoryId: diff.id, limit: 1 }),
        countProducts(region.id, diff.id),
      ])
      return { first: first[0] ?? null, count }
    })(),
    ...tileCats.map(async (c) => {
      const [first, count] = await Promise.all([
        listProducts(region.id, { categoryId: c.id, limit: 1 }),
        countProducts(region.id, c.id),
      ])
      return { handle: c.handle, count, first: first[0] ?? null }
    }),
  ])

  const oils = await (async () => {
    const oilCat = categories.find((c) => c.handle === "aroma-oil")
    if (!oilCat) return []
    return listProducts(region.id, { categoryId: oilCat.id, limit: 3 })
  })()

  /* One horizontally-scrolling rail per category. Each request returns the category's items *and*
     its true total (`count`), so the row header can say "21 products" without a second call. */
  const rails = await Promise.all(
    categories.map(async (c) => ({ cat: c, ...(await listCategoryRail(region.id, c.id, 8)) }))
  )

  // The hero shows a device, the way the mockup does. The diffuser category holds one product whose
  // photo is the floral gift pack; the plug-in diffuser photographs as the matte-black unit, so it
  // leads. Both are real records — this only decides which one the hero presents.
  const HERO_PREFERRED = ["automatic-plug-in-aroma-diffuser", "elegant-aroma-oil-diffuser-machine"]
  const featured =
    HERO_PREFERRED.map((h) => products.find((p) => p.handle === h)).find(Boolean) ?? heroCat.first ?? products[0]
  const saved = new Set(wishlist)

  const catName = (c: { name: string; handle: string }) =>
    locale === "ar" ? (CATEGORY_AR[c.handle] ?? c.name) : c.name

  /* "Shop the room": the rooms show the devices themselves — the standalone tower, the plug-in
     unit and the wall-mounted lift diffuser — fetched by handle, so the object standing in the
     photograph, the one in the card and the one the cart receives are the same record. Oils and
     sprays stay in the cards and the shelf strip. */
  const cuts = cutArt as Record<string, { w: number; h: number }>
  const deviceProducts = await listProductsByHandle(region.id, shopDeviceHandles)
  const deviceByHandle = new Map(deviceProducts.map((p) => [p.handle, p]))

  const shopRooms = SHOP_ROOMS.map((def) => {
    const placed = def.devices
      .map((d) => {
        const p = deviceByHandle.get(d.handle)
        if (!p) return null
        const art = cuts[p.handle]
        const cat = p.categories?.[0]
        return {
          id: p.id,
          handle: p.handle,
          title: p.title,
          tag: cat ? catName(cat) : "",
          price: money(lowestPrice(p), currency),
          image: p.thumbnail ?? p.images?.[0]?.url ?? null,
          variantId: p.variants?.[0]?.id ?? null,
          cut: art ? `/rooms/cut/${p.handle}.webp` : null,
          ratio: art ? art.h / art.w : null,
          x: d.x,
          y: d.y,
          h: d.h,
          amount: lowestPrice(p) ?? 0,
        }
      })
      .filter((v): v is NonNullable<typeof v> => Boolean(v))
    const total = placed.reduce((sum, p) => sum + p.amount, 0)
    return {
      key: def.key,
      img: def.img,
      name: def[locale].name,
      sub: def[locale].sub,
      total: money(total, currency),
      products: placed.map((p) => ({
        id: p.id,
        handle: p.handle,
        title: p.title,
        tag: p.tag,
        price: p.price,
        image: p.image,
        variantId: p.variantId,
        cut: p.cut,
        ratio: p.ratio,
        x: p.x,
        y: p.y,
        h: p.h,
      })),
    }
  })

  const shopLabels = {
    title: t("room.title"),
    sub: t("room.sub"),
    hint: t("room.hint"),
    prev: t("room.prev"),
    next: t("room.next"),
    close: t("room.close"),
    inRoom: t("room.inRoom"),
    inRoomSub: t("room.inRoomSub"),
    bundle: t("room.bundle"),
    bundleBusy: t("room.bundleBusy"),
    view: t("room.view"),
    add: t("card.add"),
    adding: t("card.adding"),
    added: t("card.added"),
    toast: t("room.toast"),
    toastBundle: t("room.toastBundle"),
    error: t("room.error"),
    productsN: t("room.devicesN"),
    productOne: t("room.deviceOne"),
    total: t("room.total"),
  }

  const editorialOil = oils[0] ?? featured

  const marquee = [...products.slice(0, 7).map((p) => p.title), ...oils.map((p) => p.title)]

  return (
    <>
      {/* ---------------------------------- HERO ----------------------------------
          The offer carousel: white copy panel on the left third, full-bleed photography on the
          right two thirds, five offers that wipe into each other every 4 seconds. */}
      <OfferHero
        offers={heroOffers(locale)}
        label={t("hero.offersAria")}
        prevLabel={t("hero.prevOffer")}
        nextLabel={t("hero.nextOffer")}
        rtl={locale === "ar"}
      />

      {/* --------------------------------- MARQUEE -------------------------------- */}
      {marquee.length > 0 && (
        <div className="ds-marquee" aria-hidden="true">
          <div className="ds-marquee-track">
            {[0, 1].map((pass) => (
              <span key={pass} className="ds-marquee-pass">
                {marquee.map((name, i) => (
                  <span key={`${pass}-${i}`}>
                    <span>{name}</span>
                    <i>✦</i>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------- TILES --------------------------------- */}
      <section className="ds-section">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <h2>{t("sec.categories")}</h2>
            </div>
            <Link className="ds-link-btn" href="/shop">
              {t("sec.viewAll")} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <CategoryTiles
            items={tileRest
              .filter((c) => c.first)
              .map((c) => ({
                handle: c.handle,
                name: catName({ name: tileCats.find((x) => x.handle === c.handle)?.name ?? c.handle, handle: c.handle }),
                kicker: t(`tile.${c.handle}.kicker` as "tile.diffuser.kicker"),
                blurb: t(`tile.${c.handle}.blurb` as "tile.diffuser.blurb"),
                count: c.count,
                productHandle: c.first?.handle ?? "",
                photo: c.first?.thumbnail ?? null,
              }))}
          />
        </div>
      </section>

      {/* -------------------------------- EDITORIAL -------------------------------- */}
      <section className="ds-wrap ds-editorial">
        <div className="ds-ed-img ds-ed-img-tall" data-reveal="">
          {featured && (
            <ProductStage handle={featured.handle} fallback={featured.thumbnail} alt={featured.title} />
          )}
        </div>

        <div className="ds-ed-copy" data-reveal="">
          <h2>
            {t("ed.title1")} <em>{t("ed.titleEm1")}</em>
            <br />
            {t("ed.title2")} <em>{t("ed.titleEm2")}</em>
          </h2>
          <p>{t("ed.body")}</p>
          <div className="ds-ed-notes">
            <div>
              <b>01</b>
              <span>{t("ed.note1")}</span>
            </div>
            <div>
              <b>02</b>
              <span>{t("ed.note2")}</span>
            </div>
            <div>
              <b>03</b>
              <span>{t("ed.note3")}</span>
            </div>
          </div>
          <Link className="ds-btn ds-btn-gold" href="/shop">
            {t("ed.cta")}
          </Link>
        </div>

        <div className="ds-ed-img-wrap" data-reveal="">
          <div className="ds-ed-img ds-ed-img-small">
            {editorialOil && (
              <ProductStage handle={editorialOil.handle} fallback={editorialOil.thumbnail} alt={editorialOil.title} />
            )}
          </div>
          {/* the mockup's promo tag ("Rose Taif · Limited") has no equivalent in the catalogue */}
        </div>
      </section>

      {/* ---------------------------- CATEGORY RAILS -----------------------------
          One sideways-scrolling rail per real catalogue category, instead of a four-up grid:
          every category now leads with its own products and its own count, and the row runs off
          the edge of the viewport so the sideways scroll is visible rather than guessed. */}

      <section className="ds-section" id="catalogue">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <h2>{t("sec.loved")}</h2>
              <p>{t("sec.railsSub")}</p>
            </div>
            <Link className="ds-link-btn" href="/shop">
              {t("sec.viewAll")} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {rails
          .filter((r) => r.products.length > 0)
          .map(({ cat, products: items, count }) => (
            <Rail
              key={cat.id}
              title={catName(cat)}
              count={count}
              countLabel={t("sec.productsN")}
              href={`/shop?cat=${cat.handle}`}
              viewAll={t("sec.viewAll")}
              prevLabel={t("sec.prev")}
              nextLabel={t("sec.next")}
            >
              {items.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  currency={currency}
                  rating={reviews.by_product[p.id]}
                  saved={saved.has(p.handle)}
                  t={t}
                />
              ))}
            </Rail>
          ))}
      </section>

      {/* ----------------------------- SHOP THE ROOM ------------------------------
          Four rooms, three real products each, a gold hotspot for every product. The card and
          the strip read the same catalogue record, so the price on the dot, the price in the
          card and the cart line can never disagree. */}
      <ShopRoom rooms={shopRooms} labels={shopLabels} rtl={locale === "ar"} />

      {/* -------------------------------- SUBSCRIBE ------------------------------
          One band across the frame: the promise on the left, the three bullets and the CTA on
          the right. It used to share this row with the "Live stock, real stores" panel, which
          is gone — and with it the tall white gap the two uneven cards left under the CTA. */}
      <section className="ds-section ds-section-tight">
        <div className="ds-wrap">
          <div className="ds-panel ds-sub-band" data-reveal-single="">
            <div className="ds-sub-copy">
              <h2>{t("sec.sub")}</h2>
              <p className="ds-band-copy">{t("sec.subBody")}</p>
            </div>
            <div className="ds-sub-act">
              <ul className="ds-feature-list">
                <li>
                  <span className="ds-tick">✓</span>
                  <span>{t("sec.subBullet1")}</span>
                </li>
                <li>
                  <span className="ds-tick">✓</span>
                  <span>{t("sec.subBullet2")}</span>
                </li>
                <li>
                  <span className="ds-tick">✓</span>
                  <span>{t("sec.subBullet3")}</span>
                </li>
              </ul>
              <Link className="ds-btn ds-btn-gold ds-band-cta" href="/subscribe">
                {t("sec.subCta")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------- REVIEWS --------------------------------
          Two real ratings today, so the layout must not pretend to be a wall of them:
          a dark score panel (the section's anchor) beside a single column of full-width
          review rows. The three-across grid it replaced left an empty third of the page.
          The star breakdown only renders when `latest` is the *whole* set — otherwise the
          bars would describe a sample and quietly under-report the average. */}
      <section className="ds-section ds-section-tight ds-section-last" id="reviews">
        <div className="ds-wrap">
          <div className="ds-sec-head" data-reveal-single="">
            <div>
              <h2>{t("sec.ratedBy")}</h2>
              <p className="ds-rv-sub">{t("sec.reviewsSub")}</p>
            </div>
          </div>

          {reviews.latest.length ? (
            <div className="ds-rv-split" data-reveal-group="">
              <div className="ds-rv-list">
                {reviews.latest.slice(0, 3).map((r) => {
                  const on = products.find((p) => p.id === r.product_id)
                  return (
                    <article className="ds-rv" key={r.id} data-reveal="">
                      <div className="ds-rv-top">
                        <Stars value={r.rating} showValue={false} />
                        <time className="ds-rv-date" dateTime={r.created_at}>
                          {new Date(r.created_at).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-AE", {
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      </div>
                      {r.title && (
                        <b className="ds-rv-title" dir="auto">
                          {r.title}
                        </b>
                      )}
                      {r.body && (
                        <p className="ds-rv-body" dir="auto">
                          {r.body}
                        </p>
                      )}
                      <div className="ds-rv-foot">
                        <span className="ds-avatar" aria-hidden="true">
                          {r.customer_name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="ds-rv-who">
                          <b dir="auto">{r.customer_name}</b>
                          {on && (
                            <Link className="ds-rv-prod" dir="auto" href={`/product/${on.handle}#reviews`}>
                              {on.title}
                            </Link>
                          )}
                        </div>
                        {r.verified_purchase && (
                          <span className="ds-rv-verified">{t("review.verified")}</span>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="ds-empty ds-empty-wide" data-reveal-single="">
              <div className="ds-big" aria-hidden="true">
                ✧
              </div>
              <h4>{t("review.none")}</h4>
              <p>{t("review.noneBody")}</p>
              <Link className="ds-btn ds-btn-ghost" href="/shop">
                {t("sec.viewAll")}
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
