import Link from "next/link";
import type { GoalTemplateListResponseDto } from "@pms/shared-types";
import { StatusBadge } from "@/components/atoms/status-badge";
import { NoMatches } from "@/components/molecules/no-matches";
import { DataTable, type SortDirection } from "@/components/organisms/data-table";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  TEMPLATE_VERSION_STATUS_LABELS,
  TEMPLATE_VERSION_STATUS_TONES,
} from "@/constants/domain-labels";
import { formatPosition } from "@/features/review-templates/services/goal-template-format";
import { formatWorkspaceDate } from "@/utils/workspace-date";
import { GOAL_TEMPLATE_PATH } from "@/constants/goal-template-path";
import { TABLE_NAME_LINK_CLASS } from "@/constants/table-name-link";

type GoalTemplateRow = GoalTemplateListResponseDto[number];

// Headings and values wrap, and the table scrolls before a column gets too narrow. A phone stacks the rows instead.
const TABLE_LAYOUT =
  "min-w-0 sm:[&_table]:min-w-2xl [&_th]:whitespace-normal [&_td]:whitespace-normal sm:[&_th_button]:whitespace-normal sm:[&_th:first-child]:w-1/4";

export function GoalTemplateList({
  templates,
  isLoading = false,
  isFiltered = false,
  updatedOrder,
  onSortUpdated,
  onClearFilters,
}: {
  templates: GoalTemplateListResponseDto;
  isLoading?: boolean;
  /** True while a search or the status filter is on: an empty result is a miss, not "no templates". */
  isFiltered?: boolean;
  updatedOrder?: SortDirection;
  /** Given by a list that can sort by the last update. */
  onSortUpdated?: (direction: SortDirection) => void;
  /** Given while a search or the status filter narrows the list. */
  onClearFilters?: () => void;
}) {
  const emptyMessage = isFiltered
    ? "No records match these filters."
    : "No KPI goal templates yet";

  if (!isLoading && templates.length === 0 && onClearFilters) {
    return <NoMatches message={emptyMessage} onClear={onClearFilters} />;
  }

  if (!isLoading && templates.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{emptyMessage}</EmptyTitle>
          <EmptyDescription>
            {isFiltered
              ? "Try a different search or change the status filter."
              : "When a template is available, open it here to review its indicators, targets, and weights."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className={TABLE_LAYOUT}>
      <DataTable<GoalTemplateRow>
        caption="KPI goal templates"
        rows={templates}
        isLoading={isLoading}
        getRowId={(row) => row.templateId}
        emptyMessage={emptyMessage}
        sort={
          onSortUpdated && {
            columnId: updatedOrder ? "updated" : null,
            direction: updatedOrder ?? "asc",
            onChange: (_, direction) => onSortUpdated(direction),
          }
        }
        columns={[
          {
            // An older template has no name: the position title names it.
            id: "name",
            heading: "Template Name",
            renderCell: (row) => (
              <Link href={`${GOAL_TEMPLATE_PATH}/${row.templateId}`} className={TABLE_NAME_LINK_CLASS}>
                <span className="wrap-break-word">{row.name ?? formatPosition(row.position)}</span>
              </Link>
            ),
          },
          {
            id: "position",
            heading: "Applicable Position",
            renderCell: (row) => <span className="wrap-break-word">{formatPosition(row.position)}</span>,
          },
          {
            id: "indicators",
            heading: "Indicators",
            renderCell: (row) => <span className="tabular-nums">{row.indicatorCount}</span>,
          },
          {
            id: "updated",
            heading: "Last Updated",
            sortable: true,
            renderCell: (row) => <span className="tabular-nums">{formatWorkspaceDate(row.updatedAt)}</span>,
          },
          {
            id: "status",
            heading: "Status",
            renderCell: (row) => (
              <StatusBadge label={TEMPLATE_VERSION_STATUS_LABELS[row.status]} tone={TEMPLATE_VERSION_STATUS_TONES[row.status]} />
            ),
          },
        ]}
      />
    </div>
  );
}
