import type { Block } from "@/lib/content"

/**
 * Renders the semantic blocks the importer extracted from dr-scent.com: headings keep their
 * level, consecutive list items are grouped back into a list, quotes keep their style.
 */
export function Blocks({ blocks }: { blocks: Block[] }) {
  const out: React.ReactNode[] = []
  let list: string[] = []
  let k = 0

  const flush = () => {
    if (!list.length) return
    out.push(
      <ul className="ds-prose-list" key={`ul-${k++}`}>
        {list.map((li, i) => (
          <li key={i}>
            <span className="ds-tick" aria-hidden="true">
              ✓
            </span>
            <span>{li}</span>
          </li>
        ))}
      </ul>
    )
    list = []
  }

  for (const b of blocks) {
    if ("li" in b) {
      list.push(b.li)
      continue
    }
    flush()
    if ("h" in b) {
      const Tag = (b.h <= 2 ? "h2" : b.h === 3 ? "h3" : "h4") as "h2" | "h3" | "h4"
      out.push(
        <Tag className={`ds-prose-h ds-prose-h${b.h}`} key={`h-${k++}`}>
          {b.t}
        </Tag>
      )
    } else if ("q" in b) {
      out.push(
        <blockquote className="ds-prose-quote" key={`q-${k++}`}>
          {b.q}
        </blockquote>
      )
    } else if ("p" in b) {
      out.push(
        <p className="ds-prose-p" key={`p-${k++}`}>
          {b.p}
        </p>
      )
    }
  }
  flush()

  return <div className="ds-doc-body">{out}</div>
}
