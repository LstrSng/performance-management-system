import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/molecules/page-header";
import { Skeleton } from "@/components/ui/skeleton";

import { REVIEW_TITLE, ReviewContent, type ReviewContentProps } from "./review-content";

export const metadata: Metadata = { title: REVIEW_TITLE };

export default function ReviewPage({ params, searchParams }: ReviewContentProps) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-4 px-pms-gutter py-6 pinned:pt-3 split:h-full split:pb-0">
      {/* The line under the heading names the employee, so the heading comes with the review. */}
      <Suspense
        fallback={
          <>
            {/* The place of the way back, so the heading does not move when the review arrives. */}
            <div className="grid min-w-0 gap-1 pinned:py-3">
              <Skeleton aria-hidden="true" className="h-pms-touch w-40 rounded-pms-control" />
              <PageHeader title={REVIEW_TITLE} />
            </div>
            <p role="status" className="text-pms-body text-muted-foreground">
              Loading the review.
            </p>
          </>
        }
      >
        <ReviewContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
