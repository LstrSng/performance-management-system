import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EmployeeFileContent } from "@/app/(workspace)/202-files/employees/[employee-id]/employee-file-content";
import { NoticeContent } from "@/app/(workspace)/202-files/notices/[notice-id]/notice-content";

const { notFound, getCurrentUser, getFileEmployees, getNotices, getNotice, getNoticeHistory, getJournalEntries } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  getCurrentUser: vi.fn(),
  getFileEmployees: vi.fn(),
  getNotices: vi.fn(),
  getNotice: vi.fn(),
  getNoticeHistory: vi.fn(),
  getJournalEntries: vi.fn(),
}));
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser }));
vi.mock("@/features/employee-files/services/file-reader", () => ({
  getFileEmployees,
  getNotices,
  getNotice,
  getNoticeHistory,
  getJournalEntries,
}));
vi.mock("@/features/employee-files/services/file-actions", () => ({
  saveNoticeDraft: vi.fn(),
  updateNoticeDraft: vi.fn(),
  issueNotice: vi.fn(),
  recordNoticeRead: vi.fn(async () => ({ message: null, fieldErrors: {} })),
  respondToNotice: vi.fn(),
  closeNotice: vi.fn(),
  cancelNotice: vi.fn(),
  addJournalEntry: vi.fn(),
}));

const EMPLOYEE = "00000000-0000-0000-0000-000000000027";
const MANAGER = "00000000-0000-0000-0000-000000000026";
const NOTICE = "00000000-0000-0000-0000-000000000231";
const account = (role: "ADMIN" | "MANAGER" | "USER", employeeCode: string | null = null) => ({
  userId: "1",
  email: null,
  username: role.toLowerCase(),
  role,
  employeeCode,
  firstName: null,
  lastName: null,
});
const person = {
  employeeId: EMPLOYEE,
  code: "ITI-003",
  firstName: "Juan",
  lastName: "Cruz",
  department: "Engineering",
  position: null,
  status: "active",
  activeCount: 1,
  pastCount: 0,
};
const notice = (employeeId = EMPLOYEE) => ({
  noticeId: NOTICE,
  employeeId,
  category: "conduct",
  subject: "Unapproved overtime",
  body: "Body",
  explanationDeadline: "2026-12-10",
  incidentDate: null,
  incidentReference: null,
  status: "issued",
  explanationText: null,
  explanationSubmittedAt: null,
  earlyCloseReason: null,
  cancelReason: null,
  issuedAt: "2026-12-01T01:00:00.000Z",
  closedAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

beforeEach(() => {
  for (const mock of [getCurrentUser, getFileEmployees, getNotices, getNotice, getNoticeHistory, getJournalEntries]) mock.mockReset();
  getFileEmployees.mockResolvedValue({ kind: "ok", data: [person] });
  getNotices.mockResolvedValue({ kind: "ok", data: [notice()] });
  getNotice.mockResolvedValue({ kind: "ok", data: notice() });
  getNoticeHistory.mockResolvedValue({ kind: "ok", data: [] });
  getJournalEntries.mockResolvedValue({ kind: "ok", data: [] });
});

const employeeParams = Promise.resolve({ "employee-id": EMPLOYEE });
const noticeParams = Promise.resolve({ "notice-id": NOTICE });

describe("EmployeeFileContent", () => {
  it("gives HR the notices, the journal, and both forms of the employee", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN"));
    render(<>{await EmployeeFileContent({ params: employeeParams })}</>);

    expect(screen.getByRole("heading", { name: "Juan Cruz" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Unapproved overtime" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Save Draft" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Add Entry" })).toBeVisible();
    expect(getNotices).toHaveBeenCalledWith(EMPLOYEE);
    expect(getJournalEntries).toHaveBeenCalledWith(EMPLOYEE);
  });

  it("gives a manager the record to read, with no form", async () => {
    getCurrentUser.mockResolvedValue(account("MANAGER"));
    render(<>{await EmployeeFileContent({ params: employeeParams })}</>);

    expect(screen.getByRole("link", { name: "Unapproved overtime" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Save Draft" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add Entry" })).toBeNull();
  });

  it("answers not found for an employee outside the masterlist", async () => {
    getCurrentUser.mockResolvedValue(account("MANAGER"));
    getFileEmployees.mockResolvedValue({ kind: "ok", data: [] });

    await expect(EmployeeFileContent({ params: employeeParams })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("HR as the subject", () => {
  it("gives HR their own file to read, with no form", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN", "ITI-003"));
    render(<>{await EmployeeFileContent({ params: employeeParams })}</>);

    expect(screen.queryByRole("button", { name: "Save Draft" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add Entry" })).toBeNull();
  });

  it("lets HR answer a notice about themselves, with no HR action", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN", "ITI-003"));
    render(<>{await NoticeContent({ params: noticeParams })}</>);

    expect(screen.getByRole("button", { name: "Submit Explanation" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Close Notice" })).toBeNull();
    expect(getNoticeHistory).not.toHaveBeenCalled();
  });
});

describe("NoticeContent", () => {
  it("gives HR the actions and the history", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN"));
    render(<>{await NoticeContent({ params: noticeParams })}</>);

    expect(screen.getByRole("button", { name: "Close Notice" })).toBeVisible();
    expect(getNoticeHistory).toHaveBeenCalledWith(NOTICE);
  });

  it("gives a manager the notice of a team member to read only", async () => {
    getCurrentUser.mockResolvedValue(account("MANAGER"));
    render(<>{await NoticeContent({ params: noticeParams })}</>);

    expect(screen.queryByRole("button")).toBeNull();
    expect(getNoticeHistory).not.toHaveBeenCalled();
  });

  it("lets a manager answer a notice about themselves", async () => {
    getCurrentUser.mockResolvedValue(account("MANAGER"));
    getNotice.mockResolvedValue({ kind: "ok", data: notice(MANAGER) });
    render(<>{await NoticeContent({ params: noticeParams })}</>);

    expect(screen.getByRole("button", { name: "Submit Explanation" })).toBeVisible();
  });

  it("lets an employee answer their notice, with no masterlist read", async () => {
    getCurrentUser.mockResolvedValue(account("USER"));
    render(<>{await NoticeContent({ params: noticeParams })}</>);

    expect(screen.getByRole("button", { name: "Submit Explanation" })).toBeVisible();
    expect(getFileEmployees).not.toHaveBeenCalled();
  });

  it("answers not found for a notice that the API hides", async () => {
    getCurrentUser.mockResolvedValue(account("USER"));
    getNotice.mockResolvedValue({ kind: "not_found" });

    await expect(NoticeContent({ params: noticeParams })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
