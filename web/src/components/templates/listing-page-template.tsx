import type { ReactNode } from "react";
import { ListingPaginationSkeleton } from "@/components/molecules/listing-pagination";
import { ListingToolbarSkeleton } from "@/components/molecules/listing-toolbar";
import {
  PageHeader,
  PageHeaderSkeleton,
} from "@/components/molecules/page-header";
import { PinnedBody } from "@/components/molecules/pinned-body";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { TableCard } from "@/components/molecules/table-card";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";
import { PINNED_STACK_CLASS } from "@/constants/pinned-layout";

/** Shared with `ListingPageSkeleton` so the two never drift apart. */
const PAGE_CLASS =
  "grid w-full min-w-0 gap-4 px-pms-gutter py-6 pinned:flex pinned:h-full pinned:flex-col pinned:has-data-[slot=pinned-body]:pb-0";

interface ListingPageTemplateProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** The list has tabs: they stay in place with the header, and the list scrolls what is under them. */
  hasTabs?: boolean;
  children: ReactNode;
}

export function ListingPageTemplate({
  title,
  description,
  actions,
  hasTabs = false,
  children,
}: ListingPageTemplateProps) {
  return (
    <div className={PAGE_CLASS}>
      <PageHeader title={title} description={description} actions={actions} />
      {hasTabs ? (
        <div className={`min-w-0 ${PINNED_STACK_CLASS}`}>{children}</div>
      ) : (
        <PinnedBody label={`${title} content`}>{children}</PinnedBody>
      )}
    </div>
  );
}

interface ListingPageSkeletonProps {
  description?: boolean;
  actions?: number;
  filters?: number;
  /** Real column headings when known, otherwise `columns` bars. */
  headings?: readonly string[];
  columns?: number;
  rows?: number;
  selectable?: boolean;
}

/** Loading state with the same header, toolbar, and table card as the page. */
export function ListingPageSkeleton({
  description = true,
  actions = 1,
  filters = 2,
  headings,
  columns = 5,
  rows = 8,
  selectable = false,
}: ListingPageSkeletonProps) {
  return (
    <SkeletonRegion label="Loading" className={PAGE_CLASS}>
      <PageHeaderSkeleton description={description} actions={actions} />
      <ListingToolbarSkeleton filters={filters} />
      <TableCard footer={<ListingPaginationSkeleton />}>
        <DataTableSkeleton
          headings={headings}
          columnCount={columns}
          rows={rows}
          selectable={selectable}
        />
      </TableCard>
    </SkeletonRegion>
  );
}
