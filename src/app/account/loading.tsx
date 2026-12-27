import { Skeleton, SkeletonLines } from "@/components/Skeleton"
import { LoadingNotice } from "@/components/LoadingNotice"

export default function Loading() {
  return (
    <section className="ds-section" role="status" aria-live="polite">
      <LoadingNotice k="misc.loadingAccount" />
      <div className="ds-wrap">
        <div className="ds-skel-account" aria-hidden="true">
          <Skeleton className="ds-skel-line" style={{ inlineSize: "34%", blockSize: 40 }} />
          <div className="ds-skel-panel">
            <SkeletonLines lines={2} width="70%" />
            <Skeleton className="ds-skel-pill" style={{ inlineSize: "100%", blockSize: 50 }} />
            <Skeleton className="ds-skel-pill" style={{ inlineSize: "100%", blockSize: 50 }} />
            <Skeleton className="ds-skel-pill" style={{ inlineSize: "100%", blockSize: 52 }} />
          </div>
        </div>
      </div>
    </section>
  )
}
