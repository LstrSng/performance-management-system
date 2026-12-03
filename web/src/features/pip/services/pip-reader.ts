import "server-only";

import {
  idSchema,
  improvementPlanDtoSchema,
  improvementPlanForSubjectSchema,
  improvementPlanHistoryDtoSchema,
  improvementPlanSummaryForSubjectSchema,
  nteEmployeeSummarySchema,
  type ImprovementPlanDto,
  type ImprovementPlanForSubjectDto,
  type ImprovementPlanHistoryDto,
  type ImprovementPlanSummaryForSubjectDto,
  type NteEmployeeSummaryDto,
} from "@pms/shared-types";
import { z } from "zod";

import { fetchPlan, fetchPlanHistory, fetchPlans, fetchScopedEmployees } from "@/features/pip/api/pip-requests";
import { readApi, type ApiReadResult } from "@/services/api-read";

const NOT_FOUND = { kind: "not_found" } as const;
const isGuid = (value: string) => idSchema.safeParse(value).success;

/**
 * The list mixes two shapes: staff rows, and the caller's own plan without its company and author.
 * The list shows neither field, so every row is read as the smaller shape.
 */
export const planListSchema = improvementPlanSummaryForSubjectSchema.array();

/** One plan and the side the caller reads it from. The API decides: it sends the company to staff only. */
export type PlanView =
  | { viewer: "staff"; plan: ImprovementPlanDto }
  | { viewer: "employee"; plan: ImprovementPlanForSubjectDto };

/**
 * The detail by its shape. A body with `company` is read as staff and only as staff: if it breaks
 * the staff contract, the read fails instead of falling back to the employee view without its actions.
 */
export const planViewSchema: z.ZodType<PlanView> = z.unknown().transform((body, context) => {
  if (typeof body === "object" && body !== null && "company" in body) {
    const staff = improvementPlanDtoSchema.safeParse(body);
    if (staff.success) return { viewer: "staff" as const, plan: staff.data };
  } else {
    const employee = improvementPlanForSubjectSchema.safeParse(body);
    if (employee.success) return { viewer: "employee" as const, plan: employee.data };
  }
  context.addIssue({ code: "custom", message: "The plan does not match its contract." });
  return z.NEVER;
});

export function getPlans(): Promise<ApiReadResult<ImprovementPlanSummaryForSubjectDto[]>> {
  return readApi((accessToken) => fetchPlans(accessToken), planListSchema);
}

/** A route id that is not a GUID is a plan that does not exist: no request goes out for it. */
export async function getPlan(planId: string): Promise<ApiReadResult<PlanView>> {
  if (!isGuid(planId)) return NOT_FOUND;
  return readApi((accessToken) => fetchPlan(accessToken, planId), planViewSchema);
}

export async function getPlanHistory(planId: string): Promise<ApiReadResult<ImprovementPlanHistoryDto[]>> {
  if (!isGuid(planId)) return NOT_FOUND;
  return readApi((accessToken) => fetchPlanHistory(accessToken, planId), improvementPlanHistoryDtoSchema.array());
}

/** HR: the company; a manager: the current team. An employee gets `forbidden`, which means no names. */
export function getScopedEmployees(): Promise<ApiReadResult<NteEmployeeSummaryDto[]>> {
  return readApi(fetchScopedEmployees, nteEmployeeSummarySchema.array());
}
