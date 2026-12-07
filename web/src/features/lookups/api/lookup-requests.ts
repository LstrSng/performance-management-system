import "server-only";

import { apiClient } from "@/api/api-client";
import { getApiUrl } from "@/api/api-url";
import type { LookupType } from "@/features/lookups/services/lookup-types";

/** GET /lookups/{type}. The backend answers 403 to anyone but an admin. */
export function fetchLookup(accessToken: string, type: LookupType) {
  const url = getApiUrl(`lookups/${type}`);
  if (!url) return null;

  return apiClient.get<unknown>(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    responseType: "json",
    signal: AbortSignal.timeout(10_000),
    validateStatus: (status) => status === 200 || (status >= 400 && status < 500),
  });
}