import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { z } from "zod";

import { SESSION_COOKIE } from "@/features/auth/services/session-cookie";
import { fetchLookup } from "@/features/lookups/api/lookup-requests";
import {
  EMPTY_LOOKUPS,
  LOOKUP_TYPES,
  type LookupOption,
  type LookupType,
  type Lookups,
} from "@/features/lookups/services/lookup-types";

const lookupOptionsSchema = z.array(z.object({ value: z.string(), label: z.string() }));

async function readLookup(accessToken: string, type: LookupType): Promise<readonly LookupOption[]> {
  try {
    const response = await fetchLookup(accessToken, type);
    if (response?.status !== 200) return [];
    const parsed = lookupOptionsSchema.safeParse(response.data);
    return parsed.success ? parsed.data : [];
  } catch {
    // Keep request headers out of the error. The form shows an empty list instead.
    return [];
  }
}

/**
 * Every lookup list, read once per request. Only an admin may query them: for
 * anyone else, and when the backend is down, each list is empty.
 */
export const getLookups = cache(async (): Promise<Lookups> => {
  const accessToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!accessToken) return EMPTY_LOOKUPS;

  // The HTTP client reads the clock: mark the render as request-time first.
  await connection();

  const lists = await Promise.all(LOOKUP_TYPES.map((type) => readLookup(accessToken, type)));
  return Object.fromEntries(LOOKUP_TYPES.map((type, index) => [type, lists[index]])) as Lookups;
});
