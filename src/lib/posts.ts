import fs from "node:fs"
import path from "node:path"
import type { Block } from "./content"

/**
 * Articles imported from dr-scent.com/blog (see tools/import-content.py). One JSON file holds all
 * of them — 46 posts, ~170 KB — so the blog renders from disk with no runtime call to WordPress.
 */
export type Post = {
  slug: string
  title: string
  date: string
  excerpt: string
  source: string
  blocks: Block[]
}

let cache: Post[] | null = null

export function allPosts(): Post[] {
  if (cache) return cache
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "src", "content", "posts.json"), "utf8")
    cache = (JSON.parse(raw) as Post[]).sort((a, b) => (a.date < b.date ? 1 : -1))
    return cache
  } catch {
    cache = []
    return cache
  }
}

export function getPost(slug: string): Post | null {
  return allPosts().find((p) => p.slug === slug) ?? null
}
