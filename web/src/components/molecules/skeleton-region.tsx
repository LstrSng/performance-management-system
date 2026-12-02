import type { ReactNode } from "react";

interface SkeletonRegionProps {
  /** What a screen reader says while the page loads. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * The box of a loading state. It is a status region that says it is busy, and it fades in after a
 * pause (`skeleton-reveal`): a load that ends sooner never shows one. Its boxes hold their space
 * from the first frame, so nothing moves when the page arrives. Mark each shape `aria-hidden`.
 */
export function SkeletonRegion({ label, className = "", children }: SkeletonRegionProps) {
  return (
    <div role="status" aria-busy="true" className={`skeleton-reveal ${className}`}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
