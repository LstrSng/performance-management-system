"use client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** A run of pages longer than this shows the first, the last, and the neighbors of the current one. */
const MAX_PAGE_BUTTONS = 7;

type PageItem = number | "start-gap" | "end-gap";

/** The page buttons to show, for example 1 … 5 6 7 … 20. */
function pageItems(current: number, count: number): PageItem[] {
  if (count <= MAX_PAGE_BUTTONS) return Array.from({ length: count }, (_, index) => index + 1);
  const start = Math.max(2, current - 1);
  const end = Math.min(count - 1, current + 1);
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  return [1, ...(start > 2 ? ["start-gap" as const] : []), ...middle, ...(end < count - 1 ? ["end-gap" as const] : []), count];
}

interface EmployeePaginationProps {
  page: number;
  pageSize: number;
  pageSizes: readonly number[];
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const CONTROL_CLASS = "min-h-pms-touch rounded-pms-control text-pms-label";

/**
 * rows per page, Previous, the page numbers, and Next.
 */
export function EmployeePagination({ page, pageSize, pageSizes, totalRows, onPageChange, onPageSizeChange }: EmployeePaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const firstRow = totalRows === 0 ? 0 : (current - 1) * pageSize + 1;
  const lastRow = Math.min(current * pageSize, totalRows);

  return (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
      <p role="status" className="text-pms-label tabular-nums text-muted-foreground">
        {totalRows === 0 ? "No results" : `${firstRow}–${lastRow} of ${totalRows} results`}
      </p>
      <nav aria-label="Employee pages" className="flex min-w-0 flex-wrap items-center gap-2">
        <Select
          value={pageSize}
          onValueChange={(value) => {
            if (value !== null) onPageSizeChange(value);
          }}
        >
          <SelectTrigger aria-label="Rows per page" className={`min-w-32 ${CONTROL_CLASS}`}>
            <SelectValue>{`${pageSize} per page`}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {pageSizes.map((size) => (
              <SelectItem key={size} value={size}>
                {size} per page
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" className={CONTROL_CLASS} disabled={current === 1} onClick={() => onPageChange(current - 1)}>
          Previous
        </Button>
        {pageItems(current, pageCount).map((item) =>
          typeof item === "number" ? (
            <Button
              key={item}
              type="button"
              variant={item === current ? "default" : "outline"}
              aria-label={`Page ${item}`}
              aria-current={item === current ? "page" : undefined}
              className={`min-w-pms-touch tabular-nums ${CONTROL_CLASS}`}
              onClick={() => onPageChange(item)}
            >
              {item}
            </Button>
          ) : (
            <span key={item} aria-hidden="true" className="px-1 text-muted-foreground">
              …
            </span>
          ),
        )}
        <Button
          type="button"
          variant="outline"
          className={CONTROL_CLASS}
          disabled={current === pageCount}
          onClick={() => onPageChange(current + 1)}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}
