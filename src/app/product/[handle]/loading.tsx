import { Skeleton, SkeletonLines } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loadingProduct" />
      <div className="ds-wrap">
        <div className="ds-skel-pd" aria-hidden="true">
          <Skeleton className="ds-skel-gallery" />
          <div className="ds-skel-pd-copy">
            <Skeleton className="ds-skel-line" style={{ inlineSize: "72%", blockSize: 40 }} />
            <Skeleton className="ds-skel-line" style={{ inlineSize: "46%", blockSize: 40 }} />
            <Skeleton className="ds-skel-line" style={{ inlineSize: "30%", blockSize: 14 }} />
            <SkeletonLines lines={2} width="86%" />
            <Skeleton className="ds-skel-line" style={{ inlineSize: "34%", blockSize: 30 }} />
            <div className="ds-skel-row">
              <Skeleton className="ds-skel-pill" style={{ inlineSize: 132 }} />
              <Skeleton className="ds-skel-pill" style={{ flex: 1 }} />
            </div>
            <Skeleton className="ds-skel-line" style={{ inlineSize: "100%", blockSize: 84 }} />
          </div>
        </div>
      </div>
    </section>
  )
}
