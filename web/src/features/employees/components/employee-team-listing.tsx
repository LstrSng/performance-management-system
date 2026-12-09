"use client";

import { FILTER_ALL, FilterBar } from "@/components/molecules/filter-bar";
import { ListingPagination } from "@/components/molecules/listing-pagination";
import { TableCard } from "@/components/molecules/table-card";
import { MANAGER_ASSIGNMENT_STATUS_LABELS } from "@/constants/domain-labels";
import { PAGE_SIZE_OPTIONS } from "@/constants/page-size";
import { EmployeeTeamTable } from "@/features/employees/components/employee-team-table";
import { useListUrl } from "@/features/employees/hooks/use-list-url";
import { optionsOf } from "@/features/employees/services/employee-options";
import { oneOf } from "@/features/employees/services/employee-list-params";
import {
  LIST_ASSIGNMENT_STATUSES,
  type EmployeePage,
} from "@/features/employees/services/employee-records";
import {
  buildTeamHref,
  type TeamListParams,
} from "@/features/employees/services/employee-team-params";
import {
  withCurrentOption,
  type Lookups,
} from "@/features/lookups/services/lookup-types";

const ASSIGNMENT_STATUS_OPTIONS = optionsOf(
  LIST_ASSIGNMENT_STATUSES,
  MANAGER_ASSIGNMENT_STATUS_LABELS,
);

interface EmployeeTeamListingProps {
  /** The rows of the current page. The server already applied the filters and the team scope. */
  result: EmployeePage;
  params: TeamListParams;
  /** The departments and positions of the manager's team. */
  lookups: Pick<Lookups, "departments" | "positions">;
}

/** Search, filters, table, and pager of My Team. The state lives in the URL, as on Employees. */
export function EmployeeTeamListing({
  result,
  params,
  lookups,
}: EmployeeTeamListingProps) {
  const { search, apply, changePageSize, changeSearch, clearFilters } =
    useListUrl({
      params,
      buildHref: buildTeamHref,
      clearValues: { department: "", position: "", assignmentStatus: "all" },
    });

  const isFiltered =
    params.q !== "" ||
    params.department !== "" ||
    params.position !== "" ||
    params.assignmentStatus !== "all";

  return (
    <div className="grid min-w-0 gap-5">
      <FilterBar
        searchLabel="Search employees"
        searchPlaceholder="Search team members..."
        searchValue={search}
        onSearchChange={changeSearch}
        filters={[
          // A value from the URL that the lookup lacks still shows as chosen.
          {
            id: "department",
            label: "Department",
            allLabel: "All Departments",
            value: params.department || FILTER_ALL,
            options: withCurrentOption(lookups.departments, params.department),
            onChange: (value) =>
              apply({ department: value === FILTER_ALL ? "" : value, page: 1 }),
          },
          {
            id: "position",
            label: "Position",
            allLabel: "All Positions",
            value: params.position || FILTER_ALL,
            options: withCurrentOption(lookups.positions, params.position),
            onChange: (value) =>
              apply({ position: value === FILTER_ALL ? "" : value, page: 1 }),
          },
          {
            id: "assignment-status",
            label: "Assignment Status",
            allLabel: "All Assignment Statuses",
            value:
              params.assignmentStatus === "all"
                ? FILTER_ALL
                : params.assignmentStatus,
            options: ASSIGNMENT_STATUS_OPTIONS,
            // FILTER_ALL is no status, so oneOf turns it into "all".
            onChange: (value) =>
              apply({
                assignmentStatus: oneOf(LIST_ASSIGNMENT_STATUSES, value),
                page: 1,
              }),
          },
        ]}
      />
      <TableCard
        footer={
          <ListingPagination
            page={result.page}
            pageSize={params.pageSize}
            pageSizes={PAGE_SIZE_OPTIONS}
            totalRows={result.total}
            onPageChange={(page) => apply({ page })}
            onPageSizeChange={(pageSize) => void changePageSize(pageSize)}
          />
        }
      >
        <EmployeeTeamTable
          employees={result.items}
          onClearFilters={isFiltered ? clearFilters : undefined}
        />
      </TableCard>
    </div>
  );
}
