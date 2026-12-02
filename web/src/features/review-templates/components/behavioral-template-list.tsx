"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import {
  TEMPLATE_VERSION_STATUSES,
  type BehavioralTemplateListResponseDto,
} from "@pms/shared-types";
import { StatusBadge } from "@/components/atoms/status-badge";
import { TableCard } from "@/components/molecules/table-card";
import { DataTable } from "@/components/organisms/data-table";
import { FilteredTable } from "@/components/organisms/filtered-table";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { BEHAVIORAL_TEMPLATE_PATH } from "@/constants/behavioral-template-path";
import {
  TEMPLATE_VERSION_STATUS_LABELS,
  TEMPLATE_VERSION_STATUS_TONES,
} from "@/constants/domain-labels";
import { TABLE_NAME_LINK_CLASS } from "@/constants/table-name-link";
import { formatWorkspaceDate } from "@/utils/workspace-date";

type BehavioralTemplateRow = BehavioralTemplateListResponseDto[number];

// Headings and values wrap, and the table scrolls before a column gets too narrow. A phone stacks the rows instead.
const TABLE_LAYOUT =
  "min-w-0 sm:[&_table]:min-w-2xl [&_th]:whitespace-normal [&_td]:whitespace-normal sm:[&_th_button]:whitespace-normal sm:[&_th:first-child]:w-1/4";

/**
 * A template made before the name column existed has no name: a short id names
 * it, and a missing description reads as not set.
 */
export function BehavioralTemplateList({
  templates,
  isLoading = false,
}: {
  templates: BehavioralTemplateListResponseDto;
  isLoading?: boolean;
}) {
  if (!isLoading && templates.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No behavioral assessment templates yet</EmptyTitle>
          <EmptyDescription>
            A template is a form of sections and questions that evaluators answer.
            Create one to start.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const columns: ComponentProps<typeof DataTable<BehavioralTemplateRow>>["columns"] = [
    {
      id: "template",
      heading: "Template Name",
      renderCell: (row) => (
        <Link href={`${BEHAVIORAL_TEMPLATE_PATH}/${row.templateId}`} className={TABLE_NAME_LINK_CLASS}>
          <span className="wrap-break-word">{row.name ?? `Template ${row.templateId.slice(0, 8)}`}</span>
        </Link>
      ),
    },
    {
      id: "description",
      heading: "Description",
      renderCell: (row) => <span className="wrap-break-word">{row.description || "Not set"}</span>,
    },
    {
      id: "questions",
      heading: "Questions",
      renderCell: (row) => <span className="tabular-nums">{row.questionCount}</span>,
    },
    {
      id: "updated",
      heading: "Last Updated",
      renderCell: (row) => <span className="tabular-nums">{formatWorkspaceDate(row.updatedAt)}</span>,
    },
    {
      id: "status",
      heading: "Status",
      renderCell: (row) => (
        <StatusBadge label={TEMPLATE_VERSION_STATUS_LABELS[row.status]} tone={TEMPLATE_VERSION_STATUS_TONES[row.status]} />
      ),
    },
  ];
  const getRowId = (row: BehavioralTemplateRow) => row.templateId;
  const empty = "No behavioral assessment templates yet";

  if (isLoading) {
    return (
      <div className={TABLE_LAYOUT}>
        <TableCard>
          <DataTable<BehavioralTemplateRow>
            caption="Behavioral assessment templates"
            rows={templates}
            isLoading
            getRowId={getRowId}
            emptyMessage={empty}
            columns={columns}
          />
        </TableCard>
      </div>
    );
  }

  return (
    <div className={TABLE_LAYOUT}>
      <FilteredTable<BehavioralTemplateRow>
        caption="Behavioral assessment templates"
        rows={templates}
        columns={columns}
        getRowId={getRowId}
        emptyMessage={empty}
        noMatchMessage="No templates match these filters."
        searchPlaceholder="Search templates..."
        searchText={(row) => `${row.name ?? ""} ${row.description ?? ""}`}
        sortDates={{ updated: (row) => row.updatedAt }}
        filters={[
          {
            id: "status",
            label: "Status",
            allLabel: "All Statuses",
            options: TEMPLATE_VERSION_STATUSES.map((value) => ({ value, label: TEMPLATE_VERSION_STATUS_LABELS[value] })),
            matches: (row, value) => row.status === value,
          },
        ]}
      />
    </div>
  );
}
