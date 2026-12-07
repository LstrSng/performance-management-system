"use client";

import { useEffect, useId, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ListingPaginationProps {
  page: number;
  pageSize: number;
  pageSizes: readonly number[];
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

/** The first page, the last, and the pages beside the current one. A null stands for a gap. */
function pageItems(current: number, count: number): (number | null)[] {
  const shown = [...new Set([1, current - 1, current, current + 1, count])]
    .filter((page) => page >= 1 && page <= count)
    .sort((a, b) => a - b);
  return shown.flatMap((page, index) => {
    const step = page - (shown[index - 1] ?? 0);
    // A gap of one page shows that page: an ellipsis would hide only one number.
    if (step === 2) return [page - 1, page];
    return step > 2 ? [null, page] : [page];
  });
}

const PAGE_BUTTON_CLASS = "min-h-pms-touch min-w-pms-touch rounded-pms-control tabular-nums";

export function ListingPagination({
  page,
  pageSize,
  pageSizes,
  totalRows,
  onPageChange,
  onPageSizeChange,
}: ListingPaginationProps) {
  const pageSizeId = useId();
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const firstRow = totalRows === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastRow = Math.min(currentPage * pageSize, totalRows);
  const ref = useRef<HTMLDivElement>(null);
  // The pager sits under the rows: another page shows from the top of the body that scrolls.
  useEffect(() => {
    const body = ref.current?.closest('[data-slot="pinned-body"]');
    if (body) body.scrollTop = 0;
  }, [currentPage]);

  return (
    <div ref={ref} className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2">
      <p
        role="status"
        className="me-auto text-pms-label tabular-nums text-muted-foreground"
      >
        {totalRows === 0
          ? "No records"
          : `Showing ${firstRow}–${lastRow} of ${totalRows} records`}
      </p>
      <div className="min-w-0">
        <Label htmlFor={pageSizeId} className="sr-only">
          Rows per page
        </Label>
        <Select
          value={pageSize}
          onValueChange={(value) => {
            if (value !== null) onPageSizeChange(value);
          }}
        >
          <SelectTrigger
            id={pageSizeId}
            className="min-h-pms-touch min-w-pms-touch rounded-pms-control"
          >
            <SelectValue>{pageSize} per page</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {pageSizes.map((size) => (
              <SelectItem key={size} value={size} className="min-h-pms-touch">
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Pagination aria-label="Listing pagination" className="mx-0 w-auto">
        <PaginationContent className="flex-wrap justify-end gap-2">
          <PaginationItem>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={currentPage === 1}
              className={PAGE_BUTTON_CLASS}
              onClick={() => onPageChange(currentPage - 1)}
            >
              <ChevronLeft
                aria-hidden="true"
                className="size-pms-icon-control"
              />
            </Button>
          </PaginationItem>
          <PaginationItem className="text-pms-label tabular-nums sm:hidden">
            Page {currentPage} of {pageCount}
          </PaginationItem>
          {pageItems(currentPage, pageCount).map((item, index) => (
            <PaginationItem key={item ?? `gap-${index}`} className="hidden sm:block">
              {item === null ? (
                <PaginationEllipsis />
              ) : (
                <Button
                  type="button"
                  variant={item === currentPage ? "default" : "outline"}
                  size="icon"
                  aria-label={`Page ${item}`}
                  aria-current={item === currentPage ? "page" : undefined}
                  className={PAGE_BUTTON_CLASS}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </Button>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={currentPage === pageCount}
              className={PAGE_BUTTON_CLASS}
              onClick={() => onPageChange(currentPage + 1)}
            >
              <ChevronRight
                aria-hidden="true"
                className="size-pms-icon-control"
              />
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

/** Record count on the left, page size and pager on the right. */
export function ListingPaginationSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2"
    >
      <Skeleton className="me-auto h-[1lh] w-40 text-pms-label" />
      <Skeleton className="h-pms-touch w-32 rounded-pms-control" />
      <Skeleton className="h-pms-touch w-pms-touch rounded-pms-control" />
      <Skeleton className="h-pms-touch w-pms-touch rounded-pms-control" />
      <Skeleton className="h-pms-touch w-pms-touch rounded-pms-control" />
    </div>
  );
}
