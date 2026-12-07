import Link from "next/link";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { NoMatches } from "@/components/molecules/no-matches";
import { DataTable } from "@/components/organisms/data-table";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYEE_STATUS_TONES,
  EMPLOYMENT_STATUS_LABELS,
} from "@/constants/domain-labels";
import { TABLE_NAME_LINK_CLASS } from "@/constants/table-name-link";
import { employeeFullName, shownValue, type EmployeeRecord } from "@/features/employees/services/employee-records";

// Each heading stays on one line and its column grows to fit it; values wrap. The table scrolls
// before a column gets too narrow. A phone stacks the rows instead.
const TABLE_LAYOUT =
  "min-w-0 sm:[&_table]:min-w-3xl sm:[&_th:first-child]:w-1/5 sm:[&_th]:whitespace-nowrap [&_td]:whitespace-normal";

interface EmployeeTableProps {
  employees: readonly EmployeeRecord[];
  /** The link that opens the view modal of an employee. */
  viewHref: (employee: EmployeeRecord) => string;
  isFiltered?: boolean;
  isLoading?: boolean;
  /** Given while a filter is on: an empty result offers Clear Filters. */
  onClearFilters?: () => void;
  /** The way to add the first employee, shown on an empty list (admins only). */
  emptyAction?: ReactNode;
}

/** An empty column shows "--" (display only). */
export function EmployeeTable({
  employees,
  viewHref,
  isFiltered = false,
  isLoading = false,
  onClearFilters,
  emptyAction,
}: EmployeeTableProps) {
  if (!isLoading && employees.length === 0 && onClearFilters) {
    return <NoMatches message="No employees match these filters" onClear={onClearFilters} />;
  }
  if (!isLoading && employees.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{isFiltered ? "No employees match these filters" : "No employees yet"}</EmptyTitle>
          <EmptyDescription>
            {isFiltered ? "Change or clear the filters to see more employees." : "Create an employee to start."}
          </EmptyDescription>
        </EmptyHeader>
        {emptyAction && <EmptyContent>{emptyAction}</EmptyContent>}
      </Empty>
    );
  }

  return (
    <div className={TABLE_LAYOUT}>
      <DataTable<EmployeeRecord>
        caption="Employees"
        rows={employees}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        emptyMessage="No employees yet"
        columns={[
          {
            id: "name",
            heading: "Employee",
            renderCell: (row) =>
              row.guid ? (
                <Link
                  href={viewHref(row)}
                  scroll={false}
                  className={`inline-grid gap-0.5 ${TABLE_NAME_LINK_CLASS}`}
                >
                  <span>{employeeFullName(row)}</span>
                  <span className="text-pms-label font-normal text-muted-foreground">{row.employeeCode}</span>
                </Link>
              ) : (
                <span className="inline-grid gap-0.5">
                  <span className="font-semibold">{employeeFullName(row)}</span>
                  <span className="text-pms-label text-muted-foreground">{row.employeeCode}</span>
                </span>
              ),
          },
          { id: "branch", heading: "Branch", renderCell: (row) => shownValue(row.branch) },
          { id: "department", heading: "Department", renderCell: (row) => shownValue(row.department) },
          { id: "position", heading: "Position", renderCell: (row) => shownValue(row.position) },
          { id: "assigned-manager", heading: "Assigned manager", renderCell: (row) => shownValue(row.performanceManager?.name) },
          {
            id: "employment-status",
            heading: "Employment status",
            renderCell: (row) => EMPLOYMENT_STATUS_LABELS[row.employmentStatus],
          },
          {
            id: "status",
            heading: "Status",
            renderCell: (row) => (
              <StatusBadge label={EMPLOYEE_STATUS_LABELS[row.status]} tone={EMPLOYEE_STATUS_TONES[row.status]} />
            ),
          },
        ]}
      />
    </div>
  );
}
