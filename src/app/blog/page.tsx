import Link from "next/link"
import type { Metadata } from "next"
import { allPosts } from "@/lib/posts"
import { getLocale, translator } from "@/lib/i18n"

export const instant = false

export const metadata: Metadata = {
  title: "Journal — Dr. Scent",
  description: "Scenting guides, home fragrance trends and news from Dr. Scent.",
}

/** WordPress auto-excerpts start by repeating the headline — drop that so every card reads once. */
function standfirst(title: string, excerpt: string) {
  const t = title.trim().toLowerCase()
  if (excerpt.toLowerCase().startsWith(t)) {
    const rest = excerpt.slice(title.length).replace(/^[\s:—–-]+/, "")
    return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : excerpt
  }
  return excerpt
}

export default async function BlogIndex() {
  const [locale] = await Promise.all([getLocale()])
  const t = translator(locale)
  const posts = allPosts()

  return (
    <section className="ds-section">
      <div className="ds-wrap">
        <div className="ds-sec-head" data-reveal-single="">
          <div>
            <h2>{locale === "ar" ? "المدونة" : "The Journal"}</h2>
            <p>
              {locale === "ar"
                ? "أدلة التعطير واتجاهات العطور المنزلية وأخبار دكتور سنت."
                : "Scenting guides, home fragrance trends and news from Dr. Scent."}
            </p>
          </div>
          <Link className="ds-link-btn" href="/shop">
            {t("sec.viewAll")} <span aria-hidden="true">→</span>
          </Link>
        </div>

        {posts.length ? (
          <div className="ds-post-grid" data-reveal-group="">
            {posts.map((p) => (
              <article className="ds-post-card" key={p.slug} data-reveal="">
                <time dateTime={p.date}>{p.date}</time>
                <h3>
                  <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                </h3>
                <p>{standfirst(p.title, p.excerpt)}</p>
                <Link className="ds-post-more" href={`/blog/${p.slug}`}>
                  {locale === "ar" ? "اقرأ المزيد" : "Read more"}
                  <span aria-hidden="true"> →</span>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="ds-empty ds-empty-wide">
            <div className="ds-big" aria-hidden="true">
              ✧
            </div>
            <h4>{t("review.none")}</h4>
          </div>
        )}
      </div>
    </section>
  )
}
