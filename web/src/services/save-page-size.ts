"use server";

import { cookies } from "next/headers";

import { PAGE_SIZE_COOKIE, PAGE_SIZE_MAX_AGE_SECONDS, PAGE_SIZE_OPTIONS } from "@/constants/page-size";

/**
 * Keeps the rows per page of the person. A size that no list offers is not kept: the value comes from the
 * client. The cookie is not httpOnly: it is a display preference, and the loading state reads it.
 */
export async function savePageSize(size: number): Promise<void> {
  if (!PAGE_SIZE_OPTIONS.some((option) => option === size)) return;
  (await cookies()).set(PAGE_SIZE_COOKIE, String(size), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PAGE_SIZE_MAX_AGE_SECONDS,
  });
}
