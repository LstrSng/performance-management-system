import { PINNED_BODY_CLASS } from "@/components/molecules/pinned-body";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARD_CLASS = "min-w-0 gap-0 rounded-pms-card border border-border py-0 ring-0";

/** The shape of the details page while the template is read: the header, the name card, and two sections. */
export function BehavioralTemplateDetailsSkeleton() {
  return (
    <SkeletonRegion label="Loading the template" className="grid w-full min-w-0 gap-10 px-pms-gutter py-6 pinned:flex pinned:h-full pinned:flex-col pinned:gap-4 pinned:pb-0">
      <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-3">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-8 w-96 max-w-full" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-11 w-36" />
      </div>
      <div className={PINNED_BODY_CLASS}>
        <div className="mx-auto grid w-full min-w-0 max-w-pms-detail gap-5 pinned:pt-4">
          <Card aria-hidden="true" className={CARD_CLASS}>
            <div className="grid gap-2 px-4 py-4 sm:px-6 sm:py-6">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-24" />
            </div>
          </Card>
          {[0, 1].map((section) => (
            <Card key={section} aria-hidden="true" className={CARD_CLASS}>
              <div className="grid gap-2 border-b border-border px-4 py-4 sm:px-6">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-20" />
              </div>
              <div className="grid gap-3 p-4 sm:p-6">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-16 w-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}
