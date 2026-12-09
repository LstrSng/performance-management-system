"use client";

import type { ReactNode } from "react";
import type { EmployeeStatus, EmploymentStatus } from "@pms/shared-types";

import { FILTER_ALL, FilterBar } from "@/components/molecules/filter-bar";
import { ListingPagination } from "@/components/molecules/listing-pagination";
import { TableCard } from "@/components/molecules/table-card";
import { PAGE_SIZE_OPTIONS } from "@/constants/page-size";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import { useListUrl } from "@/features/employees/hooks/use-list-url";
import { buildEmployeeHref, type EmployeeListParams } from "@/features/employees/services/employee-list-params";
import {
  EMPLOYEE_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
} from "@/features/employees/services/employee-options";
import type { EmployeePage } from "@/features/employees/services/employee-records";
import { withCurrentOption, type Lookups } from "@/features/lookups/services/lookup-types";

/** The lookup filters, shown to admins only. */
const LOOKUP_FILTERS = [
  { param: "department", lookup: "departments", label: "Department", allLabel: "All Departments" },
  { param: "position", lookup: "positions", label: "Position", allLabel: "All Positions" },
] as const;

interface EmployeeListingProps {
  /** The rows of the current page. The server already applied the filters. */
  result: EmployeePage;
  params: EmployeeListParams;
  /** The department and position lookups. Only an admin can read them, so those filters are hidden without them. */
  lookups?: Pick<Lookups, "departments" | "positions">;
  /** The way to add the first employee, shown on an empty list (admins only). */
  emptyAction?: ReactNode;
}

/**
 * Search, filters, table, and pager of the Employees list. The state lives in
 * the URL: each control replaces it and the server renders the new rows. A
 * change to a filter goes back to page 1.
 */
export function EmployeeListing({ result, params, lookups, emptyAction }: EmployeeListingProps) {
  const { search, apply, changePageSize, changeSearch, clearFilters } = useListUrl({
    params,
    buildHref: buildEmployeeHref,
    clearValues: { department: "", position: "", employmentStatus: "all", status: "all" },
  });

  const isFiltered =
    params.q !== "" ||
    params.department !== "" ||
    params.position !== "" ||
    params.employmentStatus !== "all" || params.status !== "all";

  return (
    <div className="grid min-w-0 gap-5">
      <FilterBar
        searchLabel="Search employees"
        searchPlaceholder="Search employee name, code, or email..."
        searchValue={search}
        onSearchChange={changeSearch}
        filters={[
          // A value from the URL that the lookup lacks still shows as chosen.
          ...(lookups
            ? LOOKUP_FILTERS.map(({ param, lookup, label, allLabel }) => ({
                id: param,
                label,
                allLabel,
                value: params[param] || FILTER_ALL,
                options: withCurrentOption(lookups[lookup], params[param]),
                onChange: (value: string) => apply({ [param]: value === FILTER_ALL ? "" : value, page: 1 }),
              }))
            : []),
          {
            id: "employment-status",
            label: "Employment Status",
            allLabel: "All Employment Statuses",
            value: params.employmentStatus === "all" ? FILTER_ALL : params.employmentStatus,
            options: EMPLOYMENT_STATUS_OPTIONS,
            onChange: (value) =>
              apply({ employmentStatus: value === FILTER_ALL ? "all" : (value as EmploymentStatus), page: 1 }),
          },
          {
            id: "status",
            label: "Status",
            allLabel: "All Statuses",
            value: params.status === "all" ? FILTER_ALL : params.status,
            options: EMPLOYEE_STATUS_OPTIONS,
            onChange: (value) => apply({ status: value === FILTER_ALL ? "all" : (value as EmployeeStatus), page: 1 }),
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
        <h2 className="border-b border-border px-5 py-4 text-pms-card-title">Employee List</h2>
        <EmployeeTable
          employees={result.items}
          isFiltered={isFiltered}
          onClearFilters={isFiltered ? clearFilters : undefined}
          emptyAction={emptyAction}
          viewHref={(employee) => buildEmployeeHref({ ...params, employee: employee.guid ?? "" })}
        />
      </TableCard>
    </div>
  );
}
