import type { Locale } from "./i18n"

/**
 * The five hero offers, one per photograph in `public/hero/`.
 *
 * This is the copy from the design file, kept bilingual in one place so a slide can never exist
 * in one language only — the same rule the rest of the site's dictionary follows. `href` points
 * at the real route a slide opens: a category filter where the catalogue has that category, and
 * the full shop where it does not (reed diffusers and candles are not stocked yet).
 */
export type HeroOfferCopy = {
  title: string
  sub: string
  cta: string
  big: string
  small: string
  alt: string
}

export type HeroOffer = HeroOfferCopy & {
  key: string
  img: string
  pos: string
  href: string
}

type OfferSource = {
  key: string
  img: string
  pos: string
  href: string
  en: HeroOfferCopy
  ar: HeroOfferCopy
}

const SOURCE: OfferSource[] = [
  {
    key: "exclusive",
    img: "/hero/offer-1.jpg",
    pos: "50% 50%",
    href: "/shop",
    en: {
      title: "Exclusive Offers",
      sub: "Discover long-lasting fragrances and exclusive bundles — a diffuser paired with the aroma oil your space deserves.",
      cta: "Shop Offers",
      big: "The Exclusive Collection",
      small: "Diffusers, aroma oils & home fragrance",
      alt: "Dr. Scent diffusers and reed diffusers by a bright window",
    },
    ar: {
      title: "عروض حصرية",
      sub: "اكتشف عطوراً تدوم طويلاً وباقات حصرية — جهاز تعطير مع الزيت العطري الذي تستحقه مساحتك.",
      cta: "تسوّق العروض",
      big: "المجموعة الحصرية",
      small: "أجهزة تعطير وزيوت عطرية وعطور منزلية",
      alt: "أجهزة تعطير ومعطّرات أعواد من دكتور سنت بجانب نافذة مضيئة",
    },
  },
  {
    key: "aroma-oils",
    img: "/hero/offer-2.jpg",
    pos: "50% 42%",
    href: "/shop?cat=aroma-oil",
    en: {
      title: "Exclusive Aroma Oils",
      sub: "Premium aroma oils, meticulously crafted with quality ingredients for a serene and therapeutic ambiance.",
      cta: "Shop Aroma Oils",
      big: "Crafted to Last",
      small: "Premium oils for every space",
      alt: "Dr. Scent diffuser aroma oil bottles with orange and flowers",
    },
    ar: {
      title: "زيوت عطرية حصرية",
      sub: "زيوت عطرية فاخرة مصنوعة بعناية من مكوّنات عالية الجودة لأجواء هادئة ومريحة.",
      cta: "تسوّق الزيوت",
      big: "صُنعت لتدوم",
      small: "زيوت فاخرة لكل مساحة",
      alt: "عبوات زيوت دكتور سنت العطرية مع البرتقال والزهور",
    },
  },
  {
    key: "diffusers",
    img: "/hero/offer-3.jpg",
    pos: "50% 50%",
    href: "/shop?cat=diffuser",
    en: {
      title: "Exclusive Diffusers",
      sub: "The latest arrivals in diffuser machines for your home, office, car or commercial space.",
      cta: "Shop Diffusers",
      big: "The New Collection",
      small: "Scenting, beautifully at home",
      alt: "Dr. Scent diffuser machines on a wooden platform",
    },
    ar: {
      title: "أجهزة تعطير حصرية",
      sub: "أحدث أجهزة التعطير لمنزلك أو مكتبك أو سيارتك أو مساحتك التجارية.",
      cta: "تسوّق الأجهزة",
      big: "المجموعة الجديدة",
      small: "تعطير جميل في منزلك",
      alt: "أجهزة تعطير دكتور سنت على قاعدة خشبية",
    },
  },
  {
    key: "reed-diffusers",
    img: "/hero/offer-4.jpg",
    pos: "50% 42%",
    href: "/shop",
    en: {
      title: "Exclusive Reed Diffusers",
      sub: "Fragrance that welcomes before you speak. Reed diffusers that keep every entrance quietly scented, all day.",
      cta: "Shop Reed Diffusers",
      big: "White Tea",
      small: "Always welcoming",
      alt: "Dr. Scent White Tea reed diffuser with black reeds",
    },
    ar: {
      title: "معطّرات أعواد حصرية",
      sub: "عطرٌ يرحّب قبل أن تتكلم. معطّرات أعواد تُبقي كل مدخل معطّراً بهدوء طوال اليوم.",
      cta: "تسوّق المعطّرات",
      big: "شاي أبيض",
      small: "يرحّب دائماً",
      alt: "معطّر أعواد الشاي الأبيض من دكتور سنت",
    },
  },
  {
    key: "candles",
    img: "/hero/offer-5.jpg",
    pos: "50% 55%",
    href: "/shop",
    en: {
      title: "Exclusive Candles",
      sub: "Scented candles for the hours that matter — warm light, soft fragrance, and a home that feels like yours.",
      cta: "Shop Candles",
      big: "Slow Evenings",
      small: "Warm light, soft fragrance",
      alt: "Dr. Scent scented candle jar in matte white",
    },
    ar: {
      title: "شموع حصرية",
      sub: "شموع معطّرة للساعات التي تهمّك — ضوء دافئ وعطر ناعم ومنزل يشبهك.",
      cta: "تسوّق الشموع",
      big: "أمسيات هادئة",
      small: "ضوء دافئ وعطر ناعم",
      alt: "شمعة دكتور سنت المعطّرة باللون الأبيض",
    },
  },
]

export function heroOffers(locale: Locale): HeroOffer[] {
  return SOURCE.map((o) => ({ key: o.key, img: o.img, pos: o.pos, href: o.href, ...o[locale] }))
}
