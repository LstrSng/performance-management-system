"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { EmployeeStatus, EmploymentStatus } from "@pms/shared-types";

import { FILTER_ALL } from "@/components/molecules/filter-bar";
import { FormSelect } from "@/components/molecules/form-select";
import { SearchField } from "@/components/molecules/search-field";
import { Button } from "@/components/ui/button";
import { EmployeePagination } from "@/features/employees/components/employee-pagination";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import {
  EMPLOYEE_PAGE_SIZE_COOKIE,
  EMPLOYEE_PAGE_SIZES,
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

const SEARCH_DELAY_MS = 300;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

const EMPLOYMENT_STATUS_FILTER_OPTIONS = [{ value: FILTER_ALL, label: "All employment" }, ...EMPLOYMENT_STATUS_OPTIONS];
const STATUS_FILTER_OPTIONS = [{ value: FILTER_ALL, label: "All statuses" }, ...EMPLOYEE_STATUS_OPTIONS];

/** The lookup filters, shown to admins only. */
const LOOKUP_FILTERS = [
  { param: "department", lookup: "departments", label: "Department", allLabel: "All departments" },
  { param: "position", lookup: "positions", label: "Position", allLabel: "All positions" },
] as const;

interface EmployeeListingProps {
  /** The rows of the current page. The server already applied the filters. */
  result: EmployeePage;
  params: EmployeeListParams;
  /** The department and position lookups. Only an admin can read them, so those filters are hidden without them. */
  lookups?: Pick<Lookups, "departments" | "positions">;
}

/** The filter bar of the sample design: a wide search, then the dropdowns, then Clear. */
const FILTER_CELL = "w-full min-w-0 sm:w-[calc(50%-0.5rem)] lg:w-auto lg:flex-1";

/**
 * Search, filters, table, and pager of the Employees list. The state lives in
 * the URL: each control replaces it and the server renders the new rows. A
 * change to a filter goes back to page 1.
 */
export function EmployeeListing({ result, params, lookups }: EmployeeListingProps) {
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

  /** The page size goes to a cookie, so the URL never shows it; the server reads it on refresh. */
  function changePageSize(pageSize: number) {
    document.cookie = `${EMPLOYEE_PAGE_SIZE_COOKIE}=${pageSize}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
    apply({ pageSize, page: 1 });
    router.refresh();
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


  const isFiltered =
    params.q !== "" ||
    params.department !== "" ||
    params.position !== "" ||
    params.employmentStatus !== "all" || params.status !== "all";

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex w-full min-w-0 flex-wrap items-end gap-4">
        <div className="w-full min-w-0 lg:flex-[1.7]">
          <SearchField
            label="Search employees"
            placeholder="Search employee name, code, or email..."
            value={search}
            onChange={(event) => changeSearch(event.currentTarget.value)}
          />
        </div>
        {lookups &&
          LOOKUP_FILTERS.map(({ param, lookup, label, allLabel }) => (
            <div key={param} className={FILTER_CELL}>
              {/* Options after "All". A value from the URL that the lookup lacks still shows as chosen. */}
              <FormSelect
                label={label}
                value={params[param] || FILTER_ALL}
                options={[{ value: FILTER_ALL, label: allLabel }, ...withCurrentOption(lookups[lookup], params[param])]}
                onChange={(value) => apply({ [param]: value === FILTER_ALL ? "" : value, page: 1 })}
              />
            </div>
          ))}
        <div className={FILTER_CELL}>
          <FormSelect
            label="Employment Status"
            value={params.employmentStatus === "all" ? FILTER_ALL : params.employmentStatus}
            options={EMPLOYMENT_STATUS_FILTER_OPTIONS}
            onChange={(value) =>
              apply({
                employmentStatus: value === FILTER_ALL ? "all" : (value as EmploymentStatus),
                page: 1,
              })
            }
          />
        </div>
        <div className={FILTER_CELL}>
          <FormSelect
            label="Status"
            value={params.status === "all" ? FILTER_ALL : params.status}
            options={STATUS_FILTER_OPTIONS}
            onChange={(value) => apply({ status: value === FILTER_ALL ? "all" : (value as EmployeeStatus), page: 1 })}
          />
        </div>
        {(isFiltered || search !== "") && (
          <Button
            type="button"
            variant="link"
            className="min-h-pms-touch px-1"
            onClick={() => {
              clearTimeout(timer.current);
              setSearch("");
              apply({ q: "", department: "", position: "", employmentStatus: "all", status: "all", page: 1 });
            }}
          >
            Clear
          </Button>
        )}
      </div>
      <div className="-mx-4 min-w-0 border-y border-border">
        <EmployeeTable
          employees={result.items}
          isFiltered={isFiltered}
          viewHref={(employee) => buildEmployeeHref({ ...params, employee: employee.guid ?? "" })}
        />
      </div>
      <div className="sm:[&_[role=status]]:me-auto">
        <EmployeePagination
          page={result.page}
          pageSize={params.pageSize}
          pageSizes={EMPLOYEE_PAGE_SIZES}
          totalRows={result.total}
          onPageChange={(page) => apply({ page })}
          onPageSizeChange={changePageSize}
        />
      </div>
    </div>
  );
}
