"use client";

import { useSyncExternalStore } from "react";

import { PAGE_SIZE_COOKIE } from "@/constants/page-size";

const subscribe = () => () => {};

/**
 * The rows per page that the person chose, read from the cookie of the browser, for a loading state
 * that must draw as many rows as the list will. The server answers with the default, and the
 * browser corrects it before the loading state shows: it waits 200 ms.
 */
export function useStoredPageSize<Size extends number>(allowed: readonly Size[], fallback: Size): Size {
  return useSyncExternalStore(
    subscribe,
    () => {
      const value = document.cookie
        .split("; ")
        .find((entry) => entry.startsWith(`${PAGE_SIZE_COOKIE}=`))
        ?.slice(PAGE_SIZE_COOKIE.length + 1);
      return allowed.find((size) => String(size) === value) ?? fallback;
    },
    () => fallback,
  );
}
