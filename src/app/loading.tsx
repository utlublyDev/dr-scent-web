import { SkeletonGrid, SkeletonHead, SkeletonLines } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

/* Route-level skeleton for every route that has no loading.tsx of its own. It reads as a
   heading, a lead paragraph and a grid of cards — the shape most of these routes share. */
export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loading" />
      <div className="ds-wrap">
        <SkeletonHead />
        <div style={{ marginBlockEnd: 44 }}>
          <SkeletonLines lines={2} width="58ch" />
        </div>
        <SkeletonGrid cards={4} />
      </div>
    </section>
  )
}
