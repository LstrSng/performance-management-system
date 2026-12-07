/**
 * The pick lists of the employee form and filters. Same names as the backend's
 * /lookups/{type}: the column lists come from the employees of the admin's company,
 * user-types from pms.user_role.
 */
export const LOOKUP_TYPES = ["companies", "departments", "positions", "branches", "divisions", "user-types"] as const;

export type LookupType = (typeof LOOKUP_TYPES)[number];

/** One choice: the value saved or sent, and the text shown. */
export interface LookupOption {
  value: string;
  label: string;
}

/** Each list in the backend's order. A list that could not be read is empty. */
export type Lookups = Record<LookupType, readonly LookupOption[]>;

export const EMPTY_LOOKUPS: Lookups = {
  companies: [],
  departments: [],
  positions: [],
  branches: [],
  divisions: [],
  "user-types": [],
};

/** The label of a value, or the value itself when the list does not have it. */
export function lookupLabel(options: readonly LookupOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** The options plus the current value when the list does not have it, so a saved or chosen value still shows. */
export function withCurrentOption(options: readonly LookupOption[], current: string): LookupOption[] {
  const missing = current && !options.some((option) => option.value === current);
  return missing ? [...options, { value: current, label: current }] : [...options];
}
