/**
 * The pick lists of the employee form. The column lists come from the employees of
 * the caller's company; user-types comes from pms.user_role.
 */
export const LOOKUP_TYPES = ["companies", "departments", "positions", "branches", "divisions", "user-types"] as const;

export type LookupType = (typeof LOOKUP_TYPES)[number];

/** The lookups a manager may read, for the My Team filters. Their values come from the manager's team only. */
export const MANAGER_LOOKUPS: readonly LookupType[] = ["departments", "positions"];

/** One choice: the value saved or sent, and the text shown. */
export interface LookupOption {
  value: string;
  label: string;
}
