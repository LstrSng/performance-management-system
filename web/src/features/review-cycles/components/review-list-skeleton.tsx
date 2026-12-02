"use client";

import { DEFAULT_REVIEW_PAGE_SIZE, REVIEW_PAGE_SIZES } from "@pms/shared-types";
import { useSearchParams } from "next/navigation";

import { ListingPaginationSkeleton } from "@/components/molecules/listing-pagination";
import { ListingToolbarSkeleton } from "@/components/molecules/listing-toolbar";
import { PINNED_BODY_CLASS } from "@/components/molecules/pinned-body";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { TableCard } from "@/components/molecules/table-card";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { PINNED_STACK_CLASS } from "@/constants/pinned-layout";
import { useStoredPageSize } from "@/hooks/use-stored-page-size";
import { useWorkspaceRole } from "@/hooks/use-workspace-role";

/** The headings of the table of the list. A test keeps them equal to the real ones. */
const REVIEW_LIST_HEADINGS = ["Employee Name", "Review Cycle", "Evaluation Type", "Reviewer", "Due Date", "Status"] as const;
/** My Reviews names the stage of each review, before the reviewer. */
const MY_REVIEW_HEADINGS = ["Employee Name", "Review Cycle", "Evaluation Type", "Review Type", "Reviewer", "Due Date", "Status"] as const;

/**
 * The loading state of All Reviews and My Reviews, with the box, the tabs, the filters, the
 * table, and the pager of `ReviewList`. The role chooses what the list shows over the table: a
 * manager has a third tab, and a person who is not HR reads a sentence about the scope. The tab of
 * the address (`?view=mine`) takes the cycle filter away and adds a column, as the real list does.
 */
export function ReviewListSkeleton() {
  const role = useWorkspaceRole();
  const tabCount = role === "manager" ? 3 : 2;
  const hasScope = role === "manager" || role === "employee";
  const isMine = useSearchParams().get("view") === "mine";
  const rowCount = useStoredPageSize(REVIEW_PAGE_SIZES, DEFAULT_REVIEW_PAGE_SIZE);

  return (
    <SkeletonRegion label="Loading the reviews" className={`grid min-w-0 gap-5 ${PINNED_STACK_CLASS}`}>
      <div aria-hidden="true" className="flex min-w-0 border-b border-border">
        {Array.from({ length: tabCount }, (_, index) => (
          <div key={index} data-slot="skeleton-tab" className="grid min-h-pms-touch place-items-center px-3">
            <Skeleton className="h-[1lh] w-20 text-pms-label" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className={PINNED_BODY_CLASS}>
        <div className="grid min-w-0 gap-5">
          {hasScope && (
            <div data-slot="skeleton-scope">
              <Skeleton className="h-[1lh] w-full max-w-2xl text-pms-body" />
            </div>
          )}
          <ListingToolbarSkeleton filters={isMine ? 1 : 2} />
          <TableCard footer={<ListingPaginationSkeleton />}>
            {/* The real header holds the sort button and each real row holds a status pill: both are taller than a bar. Measured at 1440 px: 45 and 50 px. On a phone each row is a card of labeled lines: 52 px a line, and 41 px for the heading row with the sort button. */}
            <div className="max-sm:[&_tbody_td]:h-[52px] max-sm:[&_thead]:h-[41px] sm:[&_tbody_td]:h-12.5 sm:[&_thead_th]:h-11.25">
              <DataTableSkeleton headings={isMine ? MY_REVIEW_HEADINGS : REVIEW_LIST_HEADINGS} rows={rowCount} hasSort />
            </div>
          </TableCard>
        </div>
      </div>
    </SkeletonRegion>
  );
}
