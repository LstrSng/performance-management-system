import { EMPLOYEE_STATUSES, EMPLOYMENT_STATUSES } from "@pms/shared-types";

import { EMPLOYEE_STATUS_LABELS, EMPLOYMENT_STATUS_LABELS } from "@/constants/domain-labels";
import type { LookupOption } from "@/features/lookups/services/lookup-types";

/** Fixed values as options, each shown by its label (or by the value itself without one). */
export function optionsOf<Value extends string>(values: readonly Value[], labels?: Record<Value, string>): LookupOption[] {
  return values.map((value) => ({ value, label: labels?.[value] ?? value }));
}

/** Shared by the form and the list filters. */
export const EMPLOYMENT_STATUS_OPTIONS = optionsOf(EMPLOYMENT_STATUSES, EMPLOYMENT_STATUS_LABELS);
export const EMPLOYEE_STATUS_OPTIONS = optionsOf(EMPLOYEE_STATUSES, EMPLOYEE_STATUS_LABELS);
