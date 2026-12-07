import Link from "next/link";

import { StatusBadge } from "@/components/atoms/status-badge";
import { DataTable } from "@/components/organisms/data-table";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYEE_STATUS_TONES,
  EMPLOYMENT_STATUS_LABELS,
} from "@/constants/domain-labels";
import { employeeFullName, shownValue, type EmployeeRecord } from "@/features/employees/services/employee-records";

const TABLE_LAYOUT =
  "@container min-w-0 [&_table]:min-w-3xl " +
  // Fixed layout: the columns share the width evenly instead of growing with their text.
  "[&_table]:table-fixed [&_th:first-child]:w-1/5 " +
  "[&_thead]:bg-muted [&_thead_tr:hover]:bg-transparent " +
  "[&_th]:px-4 [&_th]:text-pms-label [&_th]:text-muted-foreground " +
  "[&_td]:px-4 [&_td]:py-3 [&_td]:whitespace-normal " +
  // The whole row opens the details: the name link stretches over its row (see the link class).
  "[&_tbody_tr]:relative [&_tbody_tr]:cursor-pointer";

interface EmployeeTableProps {
  employees: readonly EmployeeRecord[];
  /** The link that opens the view modal of an employee. */
  viewHref: (employee: EmployeeRecord) => string;
  isFiltered?: boolean;
  isLoading?: boolean;
}

/** An empty column shows "--" (display only). */
export function EmployeeTable({ employees, viewHref, isFiltered = false, isLoading = false }: EmployeeTableProps) {
  if (!isLoading && employees.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{isFiltered ? "No employees match these filters" : "No employees yet"}</EmptyTitle>
          <EmptyDescription>
            {isFiltered ? "Change or clear the filters to see more employees." : "Create an employee to start."}
          </EmptyDescription>
        </EmptyHeader>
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
                  className="group/link inline-grid min-h-pms-touch content-center gap-0.5 rounded-pms-control after:absolute after:inset-0 after:content-['']"
                >
                  <span className="font-semibold text-primary">
                    {employeeFullName(row)}
                  </span>
                  <span className="text-pms-label text-muted-foreground">{row.employeeCode}</span>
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
