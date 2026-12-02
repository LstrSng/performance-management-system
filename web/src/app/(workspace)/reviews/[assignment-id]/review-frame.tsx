import type { ReactNode } from "react";

/** The box of Review Details. The page and its loading state both stand in it. */
export function ReviewFrame({ children }: { children: ReactNode }) {
  return <div className="flex w-full min-w-0 flex-col gap-4 px-pms-gutter py-6 pinned:pt-3 split:h-full split:pb-0">{children}</div>;
}
