import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/molecules/page-header";

import { PlanContent, type PlanContentProps } from "./plan-content";

const title = "Improvement Plan";

export const metadata: Metadata = { title };

export default function PlanPage({ params }: PlanContentProps) {
  return (
    <div className="grid w-full min-w-0 gap-4 px-pms-gutter py-6">
      <PageHeader title={title} />
      <Suspense
        fallback={
          <p role="status" className="text-pms-body text-muted-foreground">
            Loading the plan.
          </p>
        }
      >
        <PlanContent params={params} />
      </Suspense>
    </div>
  );
}
