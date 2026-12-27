import { Skeleton, SkeletonHead } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loadingOrders" />
      <div className="ds-wrap">
        <SkeletonHead wide="30%" />
        <div className="ds-skel-list" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div className="ds-skel-line-item" key={i}>
              <Skeleton className="ds-skel-thumb" />
              <div className="ds-skel-line-item-copy">
                <Skeleton className="ds-skel-line" style={{ inlineSize: "46%", blockSize: 16 }} />
                <Skeleton className="ds-skel-line" style={{ inlineSize: "24%", blockSize: 11 }} />
              </div>
              <Skeleton className="ds-skel-pill" style={{ inlineSize: 96, blockSize: 30 }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
