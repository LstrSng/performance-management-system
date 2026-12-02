import type { Metadata } from "next";
import { Suspense } from "react";

import { ReviewListSkeleton } from "@/features/review-cycles/components/review-list-skeleton";
import { ReviewsContent } from "@/features/review-cycles/components/reviews-content";
import { ReviewsPageFrame } from "@/features/review-cycles/components/reviews-page-frame";
import type { RawSearchParams } from "@/features/review-cycles/services/review-list-params";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <ReviewsPageFrame>
      <Suspense fallback={<ReviewListSkeleton />}>
        <ReviewsContent searchParams={searchParams} />
      </Suspense>
    </ReviewsPageFrame>
  );
}
