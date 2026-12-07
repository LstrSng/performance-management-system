import {
  addDays,
  createManualPlanRequestSchema,
  planWeekRequestSchema,
  type CreateManualPlanRequestDto,
  type KpiDirection,
  type PlanWeekRequestDto,
} from "@pms/shared-types";

/** The enrollment form as typed: empty text is a field left blank. */
export interface EnrollDraft {
  employeeId: string;
  title: string;
  enrollmentReason: string;
}

/** The week form as typed. The end date is not typed: a week always ends six days after it starts. */
export interface WeekDraft {
  focus: string;
  goalDescription: string;
  actions: string;
  support: string;
  targetValue: string;
  unit: string;
  direction: KpiDirection | "";
  startDate: string;
  sourceId: string;
  followUpReason: string;
}

export const EMPTY_WEEK: WeekDraft = {
  focus: "",
  goalDescription: "",
  actions: "",
  support: "",
  targetValue: "",
  unit: "",
  direction: "",
  startDate: "",
  sourceId: "",
  followUpReason: "",
};

/** A body for the API, or the problem of each field. */
export type Checked<Body> = { body: Body; errors?: undefined } | { body?: undefined; errors: Record<string, string> };

const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** The first problem of each field, from the shared schema, with the words of a blank choice. */
function errorsOf(issues: readonly { path: PropertyKey[]; message: string }[], blank: Readonly<Record<string, string>>) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? "");
    errors[field] ??= blank[field] ?? issue.message;
  }
  return errors;
}

/** The last day of a week that starts on `startDate`, or null with no start yet. */
export const weekEndOf = (startDate: string) => (startDate === "" ? null : addDays(startDate, 6));

export function enrollRequestOf(draft: EnrollDraft): Checked<CreateManualPlanRequestDto> {
  const parsed = createManualPlanRequestSchema.safeParse({ ...draft, linkedEvaluationSnapshotId: null });
  if (parsed.success) return { body: parsed.data };
  return { errors: errorsOf(parsed.error.issues, draft.employeeId === "" ? { employeeId: "Choose an employee." } : {}) };
}

/** The request of a week (Pip-006) or a follow-up week (Pip-011). A blank target is missing, never 0. */
export function weekRequestOf(draft: WeekDraft, followUpOfWeekId: string | null): Checked<PlanWeekRequestDto> {
  const blank: Record<string, string> = {};
  if (draft.targetValue.trim() === "") blank.targetValue = "Enter a target.";
  if (draft.direction === "") blank.direction = "Choose a direction.";
  if (draft.startDate === "") blank.startDate = "Choose a date.";
  const parsed = planWeekRequestSchema.safeParse({
    focus: draft.focus,
    goalDescription: draft.goalDescription,
    actions: blankToNull(draft.actions),
    support: blankToNull(draft.support),
    targetValue: draft.targetValue.trim() === "" ? undefined : Number(draft.targetValue),
    unit: draft.unit,
    direction: draft.direction === "" ? undefined : draft.direction,
    startDate: draft.startDate,
    endDate: weekEndOf(draft.startDate) ?? "",
    sourceId: blankToNull(draft.sourceId),
    followUpOfWeekId,
    followUpReason: blankToNull(draft.followUpReason),
  });
  return parsed.success ? { body: parsed.data } : { errors: errorsOf(parsed.error.issues, blank) };
}

/** A planned week as the form edits it. */
export function draftOf(week: {
  focus: string | null;
  goalDescription: string | null;
  actions: string | null;
  support: string | null;
  targetValue: number | null;
  unit: string | null;
  direction: string | null;
  startDate: string;
  sourceId: string | null;
}): WeekDraft {
  const direction = week.direction === "higher_is_better" || week.direction === "lower_is_better" ? week.direction : "";
  return {
    focus: week.focus ?? "",
    goalDescription: week.goalDescription ?? "",
    actions: week.actions ?? "",
    support: week.support ?? "",
    targetValue: week.targetValue === null ? "" : String(week.targetValue),
    unit: week.unit ?? "",
    direction,
    startDate: week.startDate,
    sourceId: week.sourceId ?? "",
    followUpReason: "",
  };
}
