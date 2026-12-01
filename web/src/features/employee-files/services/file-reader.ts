import "server-only";

import {
  idSchema,
  journalEntryDtoSchema,
  nteEmployeeSummarySchema,
  nteHistoryDtoSchema,
  nteNoticeForSubjectSchema,
  type JournalEntryDto,
  type NteEmployeeSummaryDto,
  type NteHistoryDto,
  type NteNoticeForSubjectDto,
} from "@pms/shared-types";

import {
  fetchFileEmployees,
  fetchJournalEntries,
  fetchNotice,
  fetchNoticeHistory,
  fetchNotices,
} from "@/features/employee-files/api/file-requests";
import { readApi, type ApiReadResult } from "@/services/api-read";

const NOT_FOUND = { kind: "not_found" } as const;
const isGuid = (value: string) => idSchema.safeParse(value).success;

export function getFileEmployees(): Promise<ApiReadResult<NteEmployeeSummaryDto[]>> {
  return readApi(fetchFileEmployees, nteEmployeeSummarySchema.array());
}

/**
 * The notices that the account may see. HR gets more fields than this shape; the page shows none
 * of them, so every role is read the same way.
 */
export async function getNotices(employeeId?: string): Promise<ApiReadResult<NteNoticeForSubjectDto[]>> {
  if (employeeId !== undefined && !isGuid(employeeId)) return NOT_FOUND;
  return readApi((accessToken) => fetchNotices(accessToken, employeeId), nteNoticeForSubjectSchema.array());
}

/** A route id that is not a GUID is a notice that does not exist: no request goes out for it. */
export async function getNotice(noticeId: string): Promise<ApiReadResult<NteNoticeForSubjectDto>> {
  if (!isGuid(noticeId)) return NOT_FOUND;
  return readApi((accessToken) => fetchNotice(accessToken, noticeId), nteNoticeForSubjectSchema);
}

export async function getNoticeHistory(noticeId: string): Promise<ApiReadResult<NteHistoryDto[]>> {
  if (!isGuid(noticeId)) return NOT_FOUND;
  return readApi((accessToken) => fetchNoticeHistory(accessToken, noticeId), nteHistoryDtoSchema.array());
}

export async function getJournalEntries(employeeId?: string): Promise<ApiReadResult<JournalEntryDto[]>> {
  if (employeeId !== undefined && !isGuid(employeeId)) return NOT_FOUND;
  return readApi((accessToken) => fetchJournalEntries(accessToken, employeeId), journalEntryDtoSchema.array());
}
