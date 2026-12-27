import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { allPosts, getPost } from "@/lib/posts"
import { Blocks } from "@/components/Blocks"
import { getLocale, translator } from "@/lib/i18n"

export const instant = false

export function generateStaticParams() {
  return allPosts().map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(decodeURIComponent(slug))
  if (!post) return { title: "Dr. Scent" }
  return { title: `${post.title} — Dr. Scent`, description: post.excerpt }
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPost(decodeURIComponent(slug))
  if (!post) notFound()

  const [locale] = await Promise.all([getLocale()])
  const t = translator(locale)

  const [first, ...rest] = post.blocks
  const isTitle = first && "h" in first && first.h === 1 && first.t.toLowerCase() === post.title.toLowerCase()
  const blocks = isTitle ? rest : post.blocks

  return (
    <section className="ds-section ds-doc">
      <div className="ds-wrap ds-doc-wrap">
        <nav className="ds-doc-crumbs" aria-label={t("nav.home")}>
          <Link href="/">{t("nav.home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog">{locale === "ar" ? "المدونة" : "Journal"}</Link>
          <span aria-hidden="true">/</span>
          <span>{post.date}</span>
        </nav>

        <header className="ds-doc-head">
          <h1>{post.title}</h1>
          {post.excerpt && <p className="ds-doc-lead">{post.excerpt}</p>}
        </header>

        <Blocks blocks={blocks} />

        <footer className="ds-doc-foot">
          <Link className="ds-btn ds-btn-ghost" href="/blog">
            {locale === "ar" ? "كل المقالات" : "All articles"}
          </Link>
          <a className="ds-doc-source" href={post.source} target="_blank" rel="noreferrer">
            dr-scent.com
          </a>
        </footer>
      </div>
    </section>
  )
}
