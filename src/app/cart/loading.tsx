import { Skeleton, SkeletonLines } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loadingCart" />
      <div className="ds-wrap">
        <div className="ds-skel-cart" aria-hidden="true">
          <div>
            {[0, 1, 2].map((i) => (
              <div className="ds-skel-line-item" key={i}>
                <Skeleton className="ds-skel-thumb" />
                <div className="ds-skel-line-item-copy">
                  <Skeleton className="ds-skel-line" style={{ inlineSize: "62%", blockSize: 16 }} />
                  <Skeleton className="ds-skel-line" style={{ inlineSize: "28%", blockSize: 11 }} />
                  <Skeleton className="ds-skel-pill" style={{ inlineSize: 108, blockSize: 38 }} />
                </div>
                <Skeleton className="ds-skel-line" style={{ inlineSize: 64, blockSize: 16 }} />
              </div>
            ))}
          </div>
          <aside className="ds-skel-summary">
            <Skeleton className="ds-skel-line" style={{ inlineSize: "58%", blockSize: 22 }} />
            <SkeletonLines lines={3} />
            <Skeleton className="ds-skel-pill" style={{ inlineSize: "100%", blockSize: 52 }} />
          </aside>
        </div>
      </div>
    </section>
  )
}
