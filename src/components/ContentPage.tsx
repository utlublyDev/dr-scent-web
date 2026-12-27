import Link from "next/link"
import type { Metadata } from "next"
import { getPage, lead, type ContentDoc } from "@/lib/content"
import { Blocks } from "@/components/Blocks"
import { getLocale, translator } from "@/lib/i18n"

/**
 * Renders one imported dr-scent.com content page in the storefront's own language.
 *
 * Copy is theirs (policies, FAQ, company pages); the layout is ours: serif headline, hairline
 * sections, gold-rule eyebrow, prose column. Blocks are rendered in source order, so lists stay
 * lists and headings keep their level.
 */
export async function buildMetadata(slug: string): Promise<Metadata> {
  const doc = getPage(slug)
  if (!doc) return { title: "Dr. Scent" }
  return { title: `${doc.title} — Dr. Scent`, description: lead(doc) }
}

export async function ContentPage({ slug }: { slug: string }) {
  const locale = await getLocale()
  const doc: ContentDoc | null = getPage(slug, locale)
  const t = translator(locale)

  if (!doc) {
    return (
      <section className="ds-section">
        <div className="ds-wrap">
          <p className="ds-muted">{t("misc.error")}</p>
        </div>
      </section>
    )
  }

  let blocks = doc.blocks
  // the page title and the opening paragraph are already in the header — don't print them twice
  if (blocks[0] && "h" in blocks[0] && blocks[0].h === 1 && blocks[0].t.toLowerCase() === doc.title.toLowerCase()) {
    blocks = blocks.slice(1)
  }
  if (blocks[0] && "p" in blocks[0] && blocks[0].p === lead(doc)) {
    blocks = blocks.slice(1)
  }

  return (
    <section className="ds-section ds-doc">
      <div className="ds-wrap ds-doc-wrap">
        <nav className="ds-doc-crumbs" aria-label={t("nav.home")}>
          <Link href="/">{t("nav.home")}</Link>
          <span aria-hidden="true">/</span>
          <span>{doc.title}</span>
        </nav>

        <header className="ds-doc-head">
          <h1>{doc.title}</h1>
          {lead(doc) && <p className="ds-doc-lead">{lead(doc)}</p>}
        </header>

        <Blocks blocks={blocks} />

        <footer className="ds-doc-foot">
          <Link className="ds-btn ds-btn-ghost" href="/shop">
            {t("sec.viewAll")}
          </Link>
          <a className="ds-doc-source" href={doc.source} target="_blank" rel="noreferrer">
            dr-scent.com
          </a>
        </footer>
      </div>
    </section>
  )
}
