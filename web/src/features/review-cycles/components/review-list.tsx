"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  REVIEW_PAGE_SIZES,
  REVIEW_SEARCH_MAX_LENGTH,
  type ReviewListQueryDto,
  type ReviewListResponseDto,
} from "@pms/shared-types";

import { FILTER_ALL, FilterBar } from "@/components/molecules/filter-bar";
import { ListingPagination } from "@/components/molecules/listing-pagination";
import { ListingTabs } from "@/components/molecules/listing-tabs";
import { NoMatches } from "@/components/molecules/no-matches";
import { PinnedBody } from "@/components/molecules/pinned-body";
import { TableCard } from "@/components/molecules/table-card";
import { PINNED_STACK_CLASS } from "@/constants/pinned-layout";
import { ReviewsTable } from "@/features/review-cycles/components/reviews-table";
import { buildReviewListHref, parseReviewListParams, toReviewSearch } from "@/features/review-cycles/services/review-list-params";
import { STATUS_FILTER_OPTIONS } from "@/features/review-cycles/services/status-filter";
import { savePageSize } from "@/services/save-page-size";

const SEARCH_DELAY_MS = 300;

type SelectFilter = "cycleId" | "state";

const TABS = [
  { value: "all", label: "All Reviews" },
  { value: "mine", label: "My Reviews" },
  { value: "team", label: "Team Reviews" },
] as const;
/** Only a manager has a team. */
const TABS_WITHOUT_TEAM = TABS.filter((tab) => tab.value !== "team");

/** What the list of a person who is not an administrator holds. */
function scopeWords(isManager: boolean) {
  const about = isManager ? "the reviews about you, and the reviews of your team" : "and the reviews about you";
  return `These are the reviews that you answer${isManager ? "," : ""} ${about}, in active and completed cycles.`;
}

/** The cycles that the API offers. A chosen cycle with no row stays, so its filter can be cleared. */
function toCycleOptions(cycles: ReviewListResponseDto["cycles"], selected: string | undefined) {
  const options = cycles.map((cycle) => ({ value: cycle.cycleId, label: cycle.name }));
  if (!selected || options.some((option) => option.value === selected)) return options;
  return [...options, { value: selected, label: "Selected cycle" }];
}

function emptyMessage(isFiltered: boolean, isAdmin: boolean) {
  if (isFiltered) return "No reviews match these filters.";
  return isAdmin ? "No review assignments yet." : "You have no reviews yet.";
}

export interface ReviewListProps {
  /** One page. The API already applied the role, the filters, and the search. */
  page: ReviewListResponseDto;
  params: ReviewListQueryDto;
  isAdmin: boolean;
  isManager: boolean;
}

/**
 * Search, filters, table, and pager of All Reviews. The state lives in the URL: each control
 * replaces it, and the server renders the new rows. A change to a filter goes back to page 1.
 */
export function ReviewList({ page, params, isAdmin, isManager }: ReviewListProps) {
  const router = useRouter();
  const [query, setQuery] = useState(params.q ?? "");
  // The latest params, so a handler that fires several changes keeps all of them.
  const latest = useRef(params);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    latest.current = params;
  }, [params]);
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function apply(changes: Partial<ReviewListQueryDto>) {
    latest.current = { ...latest.current, ...changes };
    router.replace(buildReviewListHref(latest.current), { scroll: false });
  }

  function changeSearch(value: string) {
    setQuery(value);
    clearTimeout(searchTimer.current);
    if (value === "") {
      // A cleared search needs no pause, and "Clear filters" clears it with the other filters.
      apply({ q: undefined, page: 1 });
      return;
    }
    searchTimer.current = setTimeout(
      () => apply({ q: value.trim().slice(0, REVIEW_SEARCH_MAX_LENGTH), page: 1 }),
      SEARCH_DELAY_MS,
    );
  }

  // The shared contract turns the chosen option into its typed value.
  function choose(id: SelectFilter, value: string) {
    const parsed = parseReviewListParams({ [id]: value === FILTER_ALL ? undefined : value });
    apply({ [id]: parsed[id], page: 1 });
  }

  /** The size is kept in a cookie of the server, and the address holds only the page. */
  async function changePageSize(pageSize: number) {
    await savePageSize(pageSize);
    apply({ page: 1 });
  }

  function clearFilters() {
    changeSearch("");
    apply({ cycleId: undefined, state: undefined });
  }

  const cycleOptions = toCycleOptions(page.cycles, params.cycleId);
  // A search or a select can be cleared. A tab narrows the list too, and stays.
  const isNarrowed = Boolean(params.cycleId || params.state || params.q);
  const isFiltered = isNarrowed || Boolean(params.view);

  return (
    <div className={`grid min-w-0 gap-5 ${PINNED_STACK_CLASS}`}>
      <ListingTabs
        label="Review lists"
        tabs={isManager ? TABS : TABS_WITHOUT_TEAM}
        value={params.view ?? "all"}
        onChange={(view) =>
          apply({ view: view === "all" ? undefined : view, page: 1, ...(view === "mine" ? { cycleId: undefined } : {}) })
        }
      />
      <PinnedBody label="Review list" resetKey={toReviewSearch(params)}>
        <div className="grid min-w-0 gap-5">
          {!isAdmin && (
            <p className="text-pms-body text-muted-foreground">{scopeWords(isManager)}</p>
          )}
          <FilterBar
            searchLabel="Search"
            searchPlaceholder="Search"
            searchValue={query}
            onSearchChange={changeSearch}
            // Written out one by one: a list built by a function reads the ref during render (react-hooks/refs).
            filters={[
              // My Reviews holds your own reviews: they need no cycle filter.
              ...(params.view !== "mine" && cycleOptions.length > 0
                ? [
                    {
                      id: "cycleId",
                      label: "Review Cycle",
                      allLabel: "All Review Cycles",
                      options: cycleOptions,
                      value: params.cycleId ?? FILTER_ALL,
                      onChange: (value: string) => choose("cycleId", value),
                    },
                  ]
                : []),
              {
                id: "state",
                label: "Status",
                allLabel: "All Statuses",
                options: STATUS_FILTER_OPTIONS,
                value: params.state ?? FILTER_ALL,
                onChange: (value: string) => choose("state", value),
              },
            ]}
          />
          <TableCard
            footer={
              <ListingPagination
                page={page.page}
                pageSize={page.pageSize}
                pageSizes={REVIEW_PAGE_SIZES}
                totalRows={page.totalItems}
                onPageChange={(next) => apply({ page: next })}
                onPageSizeChange={(pageSize) => void changePageSize(pageSize)}
              />
            }
          >
            <ReviewsTable
              rows={page.items}
              emptyMessage={emptyMessage(isFiltered, isAdmin)}
              emptyState={
                isNarrowed ? <NoMatches message={emptyMessage(isFiltered, isAdmin)} onClear={clearFilters} /> : undefined
              }
              detailSearch={toReviewSearch(params)}
              showsReviewType={params.view === "mine"}
              dueOrder={params.dueOrder}
              onSortDue={(direction) => apply({ dueOrder: direction === "desc" ? "desc" : undefined, page: 1 })}
            />
          </TableCard>
        </div>
      </PinnedBody>
    </div>
  );
}
