"use client";

import type { ReactNode } from "react";
import { SearchField } from "@/components/molecules/search-field";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface ListingToolbarProps {
  searchLabel: string;
  searchValue: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  filters?: ReactNode;
  onClear?: () => void;
}

export function ListingToolbar({
  searchLabel,
  searchValue,
  searchPlaceholder,
  onSearchChange,
  filters,
  onClear,
}: ListingToolbarProps) {
  return (
    <div className="flex w-full min-w-0 flex-wrap items-start gap-2">
      <div className="w-full min-w-0 sm:w-64">
        <SearchField
          label={searchLabel}
          value={searchValue}
          placeholder={searchPlaceholder ?? searchLabel}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
      </div>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-1 sm:justify-end">
        {filters}
        {onClear && (
          <Button
            type="button"
            variant="ghost"
            className="min-h-pms-touch rounded-pms-control"
            onClick={onClear}
          >
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}

/** Search field at the start and filter selects at the end, each of touch height. */
export function ListingToolbarSkeleton({ filters = 2 }: { filters?: number }) {
  return (
    <div
      aria-hidden="true"
      className="flex w-full min-w-0 flex-wrap items-center gap-2"
    >
      <Skeleton className="h-pms-touch w-full rounded-pms-control sm:w-64" />
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-1 sm:justify-end">
        {Array.from({ length: filters }, (_, index) => (
          <Skeleton key={index} className="h-pms-touch w-full rounded-pms-control sm:w-48" />
        ))}
      </div>
    </div>
  );
}
