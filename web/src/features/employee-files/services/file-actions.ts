"use server";

import {
  cancelNteRequestSchema,
  closeNteRequestSchema,
  createJournalEntryRequestSchema,
  idSchema,
  respondToNteRequestSchema,
  saveNteRequestSchema,
} from "@pms/shared-types";
import { refresh } from "next/cache";
import type { ZodType } from "zod";

import { postJournalEntry, postNotice, postNoticeAction, putNotice } from "@/features/employee-files/api/file-requests";
import { sendForRefusal, type Refusal, type RequestWords } from "@/services/api-send";
import type { FormActionResult } from "@/types/form-action";

const NOT_FOUND = "This notice was not found.";
const TAKEN: FormActionResult = { message: null, fieldErrors: {} };
const failed = (message: string): FormActionResult => ({ message, fieldErrors: {} });

const words = (couldNot: string, okStatus = 200): RequestWords => ({
  okStatus,
  logInAgain: "Your session ended. Log in again.",
  couldNot,
  byStatus: { 404: NOT_FOUND, 409: "This notice changed. Reload the page." },
});

/** A problem that names a field goes under that field; everything else stays at the top. */
function toResult({ text, error }: Refusal): FormActionResult {
  if (!error) return failed(text);
  const fieldErrors: Record<string, string> = {};
  const rest: string[] = [];
  for (const { field, message } of error.details) {
    if (field && field !== "body" && field !== "query") fieldErrors[field] = message;
    else rest.push(message);
  }
  return { message: [error.message, ...rest].join(" "), fieldErrors };
}

interface Send<Body> {
  schema: ZodType<Body>;
  request: (accessToken: string, body: Body) => ReturnType<typeof postNotice>;
  couldNot: string;
  okStatus?: number;
}

/** Checks the body again here: the check of the form is a convenience. The page reads again after a change. */
async function send<Body>(input: unknown, { schema, request, couldNot, okStatus }: Send<Body>): Promise<FormActionResult> {
  const body = schema.safeParse(input);
  if (!body.success) return failed("Check what you entered and try again.");
  const refusal = await sendForRefusal((accessToken) => request(accessToken, body.data), words(couldNot, okStatus));
  if (refusal) return toResult(refusal);
  refresh();
  return TAKEN;
}

const noticeId = (id: string) => (idSchema.safeParse(id).success ? id : null);

export async function saveNoticeDraft(input: unknown): Promise<FormActionResult> {
  return send(input, { schema: saveNteRequestSchema, request: postNotice, couldNot: "The draft could not be saved. Try again.", okStatus: 201 });
}

export async function updateNoticeDraft(id: string, input: unknown): Promise<FormActionResult> {
  const checked = noticeId(id);
  if (!checked) return failed(NOT_FOUND);
  return send(input, {
    schema: saveNteRequestSchema,
    request: (accessToken, body) => putNotice(accessToken, checked, body),
    couldNot: "The draft could not be saved. Try again.",
  });
}

export async function issueNotice(id: string): Promise<FormActionResult> {
  const checked = noticeId(id);
  if (!checked) return failed(NOT_FOUND);
  const refusal = await sendForRefusal(
    (accessToken) => postNoticeAction(accessToken, checked, "issuance"),
    words("The notice could not be issued. Try again."),
  );
  if (refusal) return toResult(refusal);
  refresh();
  return TAKEN;
}

/** The first opening by the employee. Nothing on the page changes, so it reads nothing again. */
export async function recordNoticeRead(id: string): Promise<FormActionResult> {
  const checked = noticeId(id);
  if (!checked) return failed(NOT_FOUND);
  const refusal = await sendForRefusal(
    (accessToken) => postNoticeAction(accessToken, checked, "read-receipt"),
    words("The opening could not be recorded."),
  );
  return refusal ? toResult(refusal) : TAKEN;
}

async function actWith<Body>(id: string, action: string, input: unknown, schema: ZodType<Body>, couldNot: string): Promise<FormActionResult> {
  const checked = noticeId(id);
  if (!checked) return failed(NOT_FOUND);
  return send(input, { schema, request: (accessToken, body) => postNoticeAction(accessToken, checked, action, body), couldNot });
}

export async function respondToNotice(id: string, input: unknown): Promise<FormActionResult> {
  return actWith(id, "response", input, respondToNteRequestSchema, "Your explanation could not be sent. Try again.");
}

export async function closeNotice(id: string, input: unknown): Promise<FormActionResult> {
  return actWith(id, "closure", input, closeNteRequestSchema, "The notice could not be closed. Try again.");
}

export async function cancelNotice(id: string, input: unknown): Promise<FormActionResult> {
  return actWith(id, "cancellation", input, cancelNteRequestSchema, "The notice could not be cancelled. Try again.");
}

export async function addJournalEntry(input: unknown): Promise<FormActionResult> {
  return send(input, {
    schema: createJournalEntryRequestSchema,
    request: postJournalEntry,
    couldNot: "The entry could not be added. Try again.",
    okStatus: 201,
  });
}
