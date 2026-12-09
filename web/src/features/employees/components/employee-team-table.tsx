import { StatusBadge } from "@/components/atoms/status-badge";
import { NoMatches } from "@/components/molecules/no-matches";
import { PersonCell } from "@/components/molecules/person-cell";
import { DataTable } from "@/components/organisms/data-table";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  MANAGER_ASSIGNMENT_STATUS_LABELS,
  MANAGER_ASSIGNMENT_STATUS_TONES,
} from "@/constants/domain-labels";
import {
  employeeFullName,
  shownValue,
  type EmployeeRecord,
} from "@/features/employees/services/employee-records";

// Headings stay on one line; values wrap. A phone stacks the rows instead.
const TABLE_LAYOUT =
  "min-w-0 sm:[&_table]:min-w-2xl sm:[&_th]:whitespace-nowrap [&_td]:whitespace-normal";

interface EmployeeTeamTableProps {
  employees: readonly EmployeeRecord[];
  isLoading?: boolean;
  /** Given while a filter is on: an empty result offers Clear Filters. */
  onClearFilters?: () => void;
}

/** The manager's team. The rows open nothing: they already show the details (Lester 2026-12-09). An empty value shows "--". */
export function EmployeeTeamTable({
  employees,
  isLoading = false,
  onClearFilters,
}: EmployeeTeamTableProps) {
  if (!isLoading && employees.length === 0 && onClearFilters) {
    return (
      <NoMatches
        message="No team members match these filters"
        onClear={onClearFilters}
      />
    );
  }
  if (!isLoading && employees.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No team members yet</EmptyTitle>
          <EmptyDescription>
            Employees assigned to you show here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className={TABLE_LAYOUT}>
      <DataTable<EmployeeRecord>
        caption="Team members"
        rows={employees}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        emptyMessage="No team members yet"
        columns={[
          {
            id: "name",
            heading: "Employee name",
            renderCell: (row) => (
              <PersonCell
                name={employeeFullName(row)}
                subtitle={row.position ?? undefined}
              />
            ),
          },
          {
            id: "department",
            heading: "Department",
            renderCell: (row) => shownValue(row.department),
          },
          {
            id: "position",
            heading: "Position",
            renderCell: (row) => shownValue(row.position),
          },
          {
            id: "assignment-status",
            heading: "Assignment status",
            renderCell: (row) =>
              row.assignmentStatus ? (
                <StatusBadge
                  label={MANAGER_ASSIGNMENT_STATUS_LABELS[row.assignmentStatus]}
                  tone={MANAGER_ASSIGNMENT_STATUS_TONES[row.assignmentStatus]}
                />
              ) : (
                shownValue(null)
              ),
          },
        ]}
      />
    </div>
  );
}
