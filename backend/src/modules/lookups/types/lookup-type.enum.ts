/**
 * The pick lists of the employee form. The column lists come from the employees of
 * the caller's company; user-types comes from pms.user_role.
 */
export const LOOKUP_TYPES = ["companies", "departments", "positions", "branches", "divisions", "user-types"] as const;

export type LookupType = (typeof LOOKUP_TYPES)[number];

/** One choice: the value saved or sent, and the text shown. */
export interface LookupOption {
  value: string;
  label: string;
}
