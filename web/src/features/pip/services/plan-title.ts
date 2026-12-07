import type { ImprovementPlanSummaryForSubjectDto } from "@pms/shared-types";

/** A plan written before titles existed has none. */
export const titleOf = (plan: Pick<ImprovementPlanSummaryForSubjectDto, "title">) => plan.title ?? "Improvement Plan";

/** "Indicator 2", by the order of the plan: the API sends no indicator name. */
export const indicatorName = (index: number) => `Indicator ${index + 1}`;
