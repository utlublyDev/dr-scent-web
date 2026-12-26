import Image from "next/image"

/**
 * Product media.
 *
 * If the catalogue has a real image (Medusa `thumbnail`, or a first `images[]` entry) it is
 * rendered. Products without media get a deliberate framed placeholder — a hairline box with the
 * house mark — rather than invented photography.
 */
export function ProductMedia({
  src,
  alt,
  className = "",
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw",
  priority = false,
}: {
  src?: string | null
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
}) {
  if (src) {
    return (
      <div className={`relative overflow-hidden rounded-[16px] border border-[var(--color-line)] bg-[var(--color-surface-2)] ${className}`}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className={`relative flex items-center justify-center rounded-[16px] border border-[var(--color-line)] bg-[var(--color-surface-2)] ${className}`}
    >
      <div className="absolute inset-4 border border-[var(--color-line)]/60" />
      <div className="relative text-center">
        <span className="block text-[10px] tracking-[0.28em] uppercase text-[var(--color-muted)]">
          Dr. Scent
        </span>
        <span className="mt-2 block h-px w-8 bg-[var(--color-gold)]/60 mx-auto" />
      </div>
    </div>
  )
}
