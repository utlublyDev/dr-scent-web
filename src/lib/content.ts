import fs from "node:fs"
import path from "node:path"

/**
 * Static content pages imported from the live dr-scent.com (see tools/import-content.py).
 *
 * The WordPress site is the source of truth for policy copy — legal text must not be re-typed or
 * paraphrased by hand. The importer writes one JSON per page; at build time we read from disk, so
 * the storefront never calls dr-scent.com at runtime.
 */
export type Block =
  | { h: number; t: string }
  | { p: string }
  | { li: string }
  | { q: string }

export type ContentDoc = {
  slug: string
  source: string
  title: string
  modified: string | null
  blocks: Block[]
  images: string[]
}

const DIR = path.join(process.cwd(), "src", "content", "pages")

/**
 * One page in the requested language. The Arabic twin is imported from the brand's own Arabic
 * page (never machine-translated) and falls back to English when a translation does not exist.
 */
export function getPage(slug: string, locale: "en" | "ar" = "en"): ContentDoc | null {
  const read = (file: string) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")) as ContentDoc
    } catch {
      return null
    }
  }
  if (locale === "ar") {
    const ar = read(`${slug}.ar.json`)
    if (ar) return ar
  }
  return read(`${slug}.json`)
}

export function listPages(): { slug: string; title: string }[] {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "src", "content", "pages.json"), "utf8")
    return JSON.parse(raw) as { slug: string; title: string }[]
  } catch {
    return []
  }
}

/** The first paragraph, used as the meta description. */
export function lead(doc: ContentDoc): string {
  const p = doc.blocks.find((b) => "p" in b) as { p: string } | undefined
  return (p?.p ?? "").slice(0, 180)
}
