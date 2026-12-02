"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The padding leaves room for a focus outline, which a scroll box would cut off. `relative` keeps
 * the hidden labels inside the box: left to the page, they stretch it past the screen.
 */
export const PINNED_BODY_CLASS =
  "relative min-w-0 rounded-pms-control focus-visible:-outline-offset-3 pinned:-mx-1.5 pinned:min-h-0 pinned:flex-1 pinned:overflow-y-auto pinned:px-1.5 pinned:pt-1.5 pinned:pb-6";

interface PinnedBodyProps {
  /** The accessible name of the region. */
  label: string;
  /** A new value shows the body from its top: another tab, for example. */
  resetKey?: string;
  children: ReactNode;
}

/**
 * The part of a page that scrolls while its header stays in place (the `pinned` variant).
 * On a small screen it is a plain block, and the whole page scrolls.
 */
export function PinnedBody({ label, resetKey, children }: PinnedBodyProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [resetKey]);

  return (
    <div ref={ref} data-slot="pinned-body" role="region" aria-label={label} tabIndex={0} className={PINNED_BODY_CLASS}>
      {children}
    </div>
  );
}
