"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { MAX_EMPLOYEE_FILTER_LENGTH } from "@/features/employees/services/employee-list-params";
import { savePageSize } from "@/services/save-page-size";

const SEARCH_DELAY_MS = 300;

/** The part of a list's URL state that every employee list shares. */
interface ListUrlParams {
  q: string;
  page: number;
  pageSize: number;
}

interface UseListUrlOptions<Params extends ListUrlParams> {
  params: Params;
  buildHref: (params: Params) => string;
  /** The filter values Clear Filters puts back; the search is cleared too. */
  clearValues: Partial<Params>;
}

/**
 * The URL state of an employee list: each change replaces the URL and the server
 * renders the new rows. The search waits for a pause; a filter change goes back to page 1.
 */
export function useListUrl<Params extends ListUrlParams>({ params, buildHref, clearValues }: UseListUrlOptions<Params>) {
  const router = useRouter();
  const [search, setSearch] = useState(params.q);
  const latest = useRef(params);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    latest.current = params;
  }, [params]);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Takes a filter of this list, or a value every list shares (search, page, page size). */
  function apply(changes: Partial<Params> | Partial<ListUrlParams>) {
    latest.current = { ...latest.current, ...changes };
    router.replace(buildHref(latest.current), { scroll: false });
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
    apply({ ...clearValues, page: 1 });
  }

  return { search, apply, changePageSize, changeSearch, clearFilters };
}
