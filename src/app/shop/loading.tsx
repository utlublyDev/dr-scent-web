import { Skeleton, SkeletonGrid, SkeletonHead } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loadingCatalogue" />
      <div className="ds-wrap">
        <SkeletonHead wide="44%" />
        <div className="ds-skel-chips" aria-hidden="true">
          {[92, 186, 118, 116, 138, 146].map((w, i) => (
            <Skeleton key={i} className="ds-skel-pill" style={{ inlineSize: w }} />
          ))}
        </div>
        <SkeletonGrid cards={8} />
      </div>
    </section>
  )
}
