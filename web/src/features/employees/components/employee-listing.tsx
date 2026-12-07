"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { EmployeeStatus, EmploymentStatus } from "@pms/shared-types";

import { FILTER_ALL, FilterBar } from "@/components/molecules/filter-bar";
import { ListingPagination } from "@/components/molecules/listing-pagination";
import { TableCard } from "@/components/molecules/table-card";
import { PAGE_SIZE_OPTIONS } from "@/constants/page-size";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import {
  MAX_EMPLOYEE_FILTER_LENGTH,
  buildEmployeeHref,
  type EmployeeListParams,
} from "@/features/employees/services/employee-list-params";
import {
  EMPLOYEE_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
} from "@/features/employees/services/employee-options";
import type { EmployeePage } from "@/features/employees/services/employee-records";
import { withCurrentOption, type Lookups } from "@/features/lookups/services/lookup-types";
import { savePageSize } from "@/services/save-page-size";

const SEARCH_DELAY_MS = 300;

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
  const router = useRouter();
  const [search, setSearch] = useState(params.q);
  const latest = useRef(params);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    latest.current = params;
  }, [params]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(changes: Partial<EmployeeListParams>) {
    latest.current = { ...latest.current, ...changes };
  router.replace(buildEmployeeHref(latest.current), { scroll: false });
  }

  /** The size goes to the shared page size cookie, so the URL never shows it; the server reads it on the new render. */
  async function changePageSize(pageSize: number) {
    await savePageSize(pageSize);
    apply({ pageSize, page: 1 });
  }

  function changeSearch(value: string) {
    setSearch(value);
    clearTimeout(timer.current);
    if (value === "") {
      apply({ q: "", page: 1 });
      return;
    }
    timer.current = setTimeout(
      () => apply({ q: value.trim().slice(0, MAX_EMPLOYEE_FILTER_LENGTH), page: 1 }),
      SEARCH_DELAY_MS,
    );
  }


  /** Clears the search first, so a search still waiting for its pause never comes back. */
  function clearFilters() {
    changeSearch("");
    apply({ department: "", position: "", employmentStatus: "all", status: "all", page: 1 });
  }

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
