import "server-only";

import { cookies } from "next/headers";

import { PAGE_SIZE_COOKIE } from "@/constants/page-size";

/** The rows per page that the person chose, when the list offers it, and the default otherwise. */
export async function getPageSize<Size extends number>(allowed: readonly Size[], fallback: Size): Promise<Size> {
  const value = (await cookies()).get(PAGE_SIZE_COOKIE)?.value;
  return allowed.find((size) => String(size) === value) ?? fallback;
}
