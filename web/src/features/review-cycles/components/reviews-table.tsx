import type { ReviewListRowDto } from "@pms/shared-types";
import Link from "next/link";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { DataTable, type SortDirection } from "@/components/organisms/data-table";
import {
  EVALUATION_STATUS_LABELS,
  EVALUATION_STATUS_TONES,
  EVALUATION_TYPE_LABELS,
  EVALUATOR_TYPE_LABELS,
} from "@/constants/domain-labels";
import { TABLE_NAME_LINK_CLASS } from "@/constants/table-name-link";
import { formatWorkspaceDate } from "@/utils/workspace-date";

interface ReviewsTableProps {
  rows: readonly ReviewListRowDto[];
  emptyMessage: string;
  /** Replaces the plain message, for example with a way to clear the filters. */
  emptyState?: ReactNode;
  isLoading?: boolean;
  /** The query of the list, so the way back from a review restores it. */
  detailSearch?: string;
  /** The order of the due date. Left out means earliest first. */
  dueOrder?: SortDirection;
  /** Given by a list that can ask the API for the other order. */
  onSortDue?: (direction: SortDirection) => void;
  /** My Reviews names the stage of each review. */
  showsReviewType?: boolean;
}

/** Every row opens its review: the API lists only rows that the caller may read. */
export function ReviewsTable({ rows, emptyMessage, emptyState, isLoading = false, detailSearch = "", dueOrder = "asc", onSortDue, showsReviewType = false }: ReviewsTableProps) {
  return (
    <DataTable
      caption="Review assignments"
      rows={rows}
      isLoading={isLoading}
      getRowId={(row) => row.assignmentId}
      emptyMessage={emptyMessage}
      emptyState={emptyState}
      sort={onSortDue && { columnId: "due", direction: dueOrder, onChange: (_, direction) => onSortDue(direction) }}
      columns={[
        {
          id: "subject",
          heading: "Employee Name",
          renderCell: (row) => (
            <div className="grid">
              <Link href={`/reviews/${row.assignmentId}${detailSearch}`} className={TABLE_NAME_LINK_CLASS}>
                {row.subjectName}
                <span className="sr-only">
                  : open the {EVALUATOR_TYPE_LABELS[row.perspective]} review in {row.cycleName}
                </span>
              </Link>
            </div>
          ),
        },
        { id: "cycle", heading: "Review Cycle", renderCell: (row) => <span className="whitespace-normal">{row.cycleName}</span> },
        { id: "evaluation", heading: "Evaluation Type", renderCell: (row) => EVALUATION_TYPE_LABELS[row.evaluationType] },
        ...(showsReviewType
          ? [{ id: "type", heading: "Review Type", renderCell: (row: ReviewListRowDto) => EVALUATOR_TYPE_LABELS[row.perspective] }]
          : []),
        { id: "reviewer", heading: "Reviewer", renderCell: (row) => row.evaluatorName },
        { id: "due", heading: "Due Date", sortable: true, renderCell: (row) => formatWorkspaceDate(row.deadline) },
        {
          id: "status",
          heading: "Status",
          // Late work reads as Overdue: its stored state stays what it was (PRD Rev-004).
          renderCell: (row) =>
            row.isOverdue ? (
              <StatusBadge label="Overdue" tone="alert" />
            ) : (
              <StatusBadge label={EVALUATION_STATUS_LABELS[row.state]} tone={EVALUATION_STATUS_TONES[row.state]} />
            ),
        },
      ]}
    />
  );
}
