"use server";

import {
  assessPlanWeekRequestSchema,
  cancelPlanRequestSchema,
  closePlanRequestSchema,
  createManualPlanRequestSchema,
  excludeIndicatorRequestSchema,
  idSchema,
  planWeekProgressRequestSchema,
  planWeekRequestSchema,
  returnPlanWeekRequestSchema,
} from "@pms/shared-types";
import { refresh } from "next/cache";
import type { ZodType } from "zod";

import {
  deleteSourceExclusion,
  postPipAction,
  postPlan,
  postPlanWeek,
  putPlanWeek,
  putWeekProgress,
} from "@/features/pip/api/pip-requests";
import { sendForRefusal, type Refusal, type RequestWords } from "@/services/api-send";
import type { FormActionResult } from "@/types/form-action";

/** A form result, and the reasons a plan cannot start or close, one line each. */
export type PipActionResult = FormActionResult & { blockers: string[] };

type Request = (accessToken: string) => ReturnType<typeof postPipAction>;

const NOT_FOUND = "This plan was not found.";
const TAKEN: PipActionResult = { message: null, fieldErrors: {}, blockers: [] };
const failed = (message: string): PipActionResult => ({ message, fieldErrors: {}, blockers: [] });
const checkedId = (id: string) => (idSchema.safeParse(id).success ? id : null);

const words = (couldNot: string, okStatus: number): RequestWords => ({
  okStatus,
  logInAgain: "Your session ended. Log in again.",
  couldNot,
  byStatus: { 404: NOT_FOUND, 409: "This plan changed. Reload the page." },
});

/**
 * A form puts each problem under the field that the API names, the rest at the top. A gate
 * (activation, closure) lists every blocker instead: their fields are weeks and sources, not inputs.
 */
function toResult({ text, error }: Refusal, isGate: boolean): PipActionResult {
  if (!error) return failed(text);
  if (isGate) return { message: error.message, fieldErrors: {}, blockers: error.details.map((detail) => detail.message) };
  const fieldErrors: Record<string, string> = {};
  const rest: string[] = [];
  for (const { field, message } of error.details) {
    if (field && field !== "body" && field !== "query") fieldErrors[field] = message;
    else rest.push(message);
  }
  return { message: [error.message, ...rest].join(" "), fieldErrors, blockers: [] };
}

interface Send {
  request: Request;
  couldNot: string;
  okStatus?: number;
  isGate?: boolean;
}

/** The page reads again after a change, so every view shows the new state. */
async function send({ request, couldNot, okStatus = 200, isGate = false }: Send): Promise<PipActionResult> {
  const refusal = await sendForRefusal(request, words(couldNot, okStatus));
  if (refusal) return toResult(refusal, isGate);
  refresh();
  return TAKEN;
}

/** Checks the body again here: the check of the form is a convenience. */
async function sendBody<Body>(input: unknown, schema: ZodType<Body>, build: (body: Body) => Send): Promise<PipActionResult> {
  const body = schema.safeParse(input);
  if (!body.success) return failed("Check what you entered and try again.");
  return send(build(body.data));
}

export async function enrollPlan(input: unknown): Promise<PipActionResult> {
  return sendBody(input, createManualPlanRequestSchema, (body) => ({
    request: (accessToken) => postPlan(accessToken, body),
    couldNot: "The plan could not be created. Try again.",
    okStatus: 201,
  }));
}

export async function planWeek(planId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(planId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, planWeekRequestSchema, (body) => ({
    request: (accessToken) => postPlanWeek(accessToken, id, body),
    couldNot: "The week could not be planned. Try again.",
    okStatus: 201,
  }));
}

export async function updateWeek(weekId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(weekId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, planWeekRequestSchema, (body) => ({
    request: (accessToken) => putPlanWeek(accessToken, id, body),
    couldNot: "The week could not be saved. Try again.",
  }));
}

export async function excludeSource(sourceId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(sourceId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, excludeIndicatorRequestSchema, (body) => ({
    request: (accessToken) => postPipAction(accessToken, `pip-sources/${id}/exclusion`, body),
    couldNot: "The indicator could not be excluded. Try again.",
  }));
}

export async function restoreSource(sourceId: string): Promise<PipActionResult> {
  const id = checkedId(sourceId);
  if (!id) return failed(NOT_FOUND);
  return send({ request: (accessToken) => deleteSourceExclusion(accessToken, id), couldNot: "The indicator could not be restored. Try again." });
}

export async function reviewReferral(sourceId: string): Promise<PipActionResult> {
  const id = checkedId(sourceId);
  if (!id) return failed(NOT_FOUND);
  return send({
    request: (accessToken) => postPipAction(accessToken, `pip-sources/${id}/referral-review`),
    couldNot: "The referral could not be marked reviewed. Try again.",
  });
}

export async function activatePlan(planId: string): Promise<PipActionResult> {
  const id = checkedId(planId);
  if (!id) return failed(NOT_FOUND);
  return send({
    request: (accessToken) => postPipAction(accessToken, `pip-plans/${id}/activation`),
    couldNot: "The plan could not be started. Try again.",
    isGate: true,
  });
}

export async function acknowledgePlan(planId: string): Promise<PipActionResult> {
  const id = checkedId(planId);
  if (!id) return failed(NOT_FOUND);
  return send({
    request: (accessToken) => postPipAction(accessToken, `pip-plans/${id}/acknowledgement`),
    couldNot: "Your acknowledgement could not be saved. Try again.",
  });
}

export async function saveProgress(weekId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(weekId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, planWeekProgressRequestSchema, (body) => ({
    request: (accessToken) => putWeekProgress(accessToken, id, body),
    couldNot: "Your progress could not be saved. Try again.",
  }));
}

export async function returnUpdate(weekId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(weekId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, returnPlanWeekRequestSchema, (body) => ({
    request: (accessToken) => postPipAction(accessToken, `pip-weeks/${id}/return`, body),
    couldNot: "The update could not be returned. Try again.",
  }));
}

export async function assessWeek(weekId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(weekId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, assessPlanWeekRequestSchema, (body) => ({
    request: (accessToken) => postPipAction(accessToken, `pip-weeks/${id}/assess`, body),
    couldNot: "The week could not be assessed. Try again.",
  }));
}

export async function closePlan(planId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(planId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, closePlanRequestSchema, (body) => ({
    request: (accessToken) => postPipAction(accessToken, `pip-plans/${id}/close`, body),
    couldNot: "The plan could not be closed. Try again.",
    isGate: true,
  }));
}

export async function cancelPlan(planId: string, input: unknown): Promise<PipActionResult> {
  const id = checkedId(planId);
  if (!id) return failed(NOT_FOUND);
  return sendBody(input, cancelPlanRequestSchema, (body) => ({
    request: (accessToken) => postPipAction(accessToken, `pip-plans/${id}/cancel`, body),
    couldNot: "The plan could not be cancelled. Try again.",
  }));
}
