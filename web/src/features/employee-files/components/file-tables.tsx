import type { JournalEntryDto, NteEmployeeSummaryDto, NteNoticeForSubjectDto } from "@pms/shared-types";
import Link from "next/link";

import { StatusBadge } from "@/components/atoms/status-badge";
import { DataTable } from "@/components/organisms/data-table";
import { NTE_STATUS_LABELS, NTE_STATUS_TONES } from "@/constants/domain-labels";
import { formatWorkspaceDate } from "@/utils/workspace-date";

const LINK = "text-primary underline-offset-4 hover:underline focus-visible:underline";
const day = (value: string) => formatWorkspaceDate(`${value}T00:00:00+08:00`);
export const nameOf = (person: Pick<NteEmployeeSummaryDto, "firstName" | "lastName">) => `${person.firstName} ${person.lastName}`;
export const employeeHref = (employeeId: string) => `/202-files/employees/${employeeId}`;

export function NoticeTable({ caption, rows }: { caption: string; rows: readonly NteNoticeForSubjectDto[] }) {
  return (
    <DataTable
      caption={caption}
      rows={rows}
      getRowId={(row) => row.noticeId}
      emptyMessage="No notices to explain."
      columns={[
        {
          id: "subject",
          heading: "Subject",
          renderCell: (row) => (
            <Link className={LINK} href={`/202-files/notices/${row.noticeId}`}>
              {row.subject}
            </Link>
          ),
        },
        { id: "category", heading: "Category", renderCell: (row) => row.category },
        { id: "status", heading: "Status", renderCell: (row) => <StatusBadge label={NTE_STATUS_LABELS[row.status]} tone={NTE_STATUS_TONES[row.status]} /> },
        { id: "deadline", heading: "Explanation Deadline", renderCell: (row) => day(row.explanationDeadline) },
      ]}
    />
  );
}

/** The NTE masterlist: one row per employee with the count of active and past notices. */
export function MasterlistTable({ rows }: { rows: readonly NteEmployeeSummaryDto[] }) {
  return (
    <DataTable
      caption="Employees"
      rows={rows}
      getRowId={(row) => row.employeeId}
      emptyMessage="No employees to show."
      columns={[
        {
          id: "name",
          heading: "Employee",
          renderCell: (row) => (
            <Link className={LINK} href={employeeHref(row.employeeId)}>
              {nameOf(row)}
            </Link>
          ),
        },
        { id: "code", heading: "Employee ID", renderCell: (row) => row.code },
        { id: "department", heading: "Department", renderCell: (row) => row.department },
        { id: "active", heading: "Active Notices", align: "end", renderCell: (row) => <span className="tabular-nums">{row.activeCount}</span> },
        { id: "past", heading: "Past Notices", align: "end", renderCell: (row) => <span className="tabular-nums">{row.pastCount}</span> },
      ]}
    />
  );
}

interface JournalTableProps {
  rows: readonly JournalEntryDto[];
  /** Names by employee GUID, from the masterlist. Without one, the column is left out. */
  names?: ReadonlyMap<string, string>;
}

export function JournalTable({ rows, names }: JournalTableProps) {
  const employeeColumn = {
    id: "employee",
    heading: "Employee",
    renderCell: (row: JournalEntryDto) => (
      <Link className={LINK} href={employeeHref(row.employeeId)}>
        {names?.get(row.employeeId) ?? "Employee"}
      </Link>
    ),
  };
  return (
    <DataTable
      caption="Journal entries"
      rows={rows}
      getRowId={(row) => row.entryId}
      emptyMessage="No journal entries."
      columns={[
        { id: "date", heading: "Date", renderCell: (row) => day(row.entryDate) },
        ...(names ? [employeeColumn] : []),
        { id: "type", heading: "Type", renderCell: (row) => row.entryType },
        { id: "title", heading: "Title", renderCell: (row) => row.title },
        { id: "description", heading: "Description", renderCell: (row) => row.description },
      ]}
    />
  );
}
