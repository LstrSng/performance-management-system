import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FilesContent } from "@/app/(workspace)/202-files/files-content";

const { getCurrentUser, getFileEmployees, getNotices, getJournalEntries } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getFileEmployees: vi.fn(),
  getNotices: vi.fn(),
  getJournalEntries: vi.fn(),
}));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser }));
vi.mock("@/features/employee-files/services/file-reader", () => ({ getFileEmployees, getNotices, getJournalEntries }));

const EMPLOYEE = "00000000-0000-0000-0000-000000000027";
const NOTICE = "00000000-0000-0000-0000-000000000231";
const user = (role: "ADMIN" | "MANAGER" | "USER") => ({
  userId: "1",
  email: null,
  username: role.toLowerCase(),
  role,
  employeeCode: null,
  firstName: null,
  lastName: null,
});
const notice = {
  noticeId: NOTICE,
  employeeId: EMPLOYEE,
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
};
const employee = {
  employeeId: EMPLOYEE,
  code: "ITI-003",
  firstName: "Juan",
  lastName: "Cruz",
  department: "Engineering",
  position: null,
  status: "active",
  activeCount: 2,
  pastCount: 1,
};
const entry = {
  entryId: "00000000-0000-0000-0000-000000000221",
  employeeId: EMPLOYEE,
  authorId: "00000000-0000-0000-0000-000000000025",
  company: "Acme",
  entryDate: "2026-11-04",
  entryType: "progress",
  title: "Feature release",
  description: "Shipped it.",
  cycleId: null,
  createdAt: "2026-11-04T00:00:00.000Z",
};

beforeEach(() => {
  for (const mock of [getCurrentUser, getFileEmployees, getNotices, getJournalEntries]) mock.mockReset();
  getFileEmployees.mockResolvedValue({ kind: "ok", data: [employee] });
  getNotices.mockResolvedValue({ kind: "ok", data: [notice] });
  getJournalEntries.mockResolvedValue({ kind: "ok", data: [entry] });
});

async function renderContent() {
  render(<>{await FilesContent()}</>);
}

describe("FilesContent", () => {
  it("gives an employee their own notices only, with no journal and no masterlist", async () => {
    getCurrentUser.mockResolvedValue(user("USER"));
    await renderContent();

    expect(screen.getByRole("heading", { name: "My Notices" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Unapproved overtime" })).toHaveAttribute("href", `/202-files/notices/${NOTICE}`);
    expect(screen.getByText("Issued")).toBeVisible();
    expect(screen.queryByRole("tab")).toBeNull();
    expect(getJournalEntries).not.toHaveBeenCalled();
    expect(getFileEmployees).not.toHaveBeenCalled();
  });

  it("gives HR the Journal Entries and NTE Files tabs", async () => {
    getCurrentUser.mockResolvedValue(user("ADMIN"));
    await renderContent();
    const interact = userEvent.setup();

    expect(screen.getByRole("tab", { name: /Journal Entries/ })).toBeVisible();
    expect(screen.getByText("Feature release")).toBeVisible();
    expect(screen.getByRole("link", { name: "Juan Cruz" })).toHaveAttribute("href", `/202-files/employees/${EMPLOYEE}`);

    await interact.click(screen.getByRole("tab", { name: /NTE Files/ }));

    const row = screen.getByRole("row", { name: /ITI-003/ });
    expect(row).toHaveTextContent("2");
    expect(row).toHaveTextContent("1");
  });

  it("says so when the account may not read the files", async () => {
    getCurrentUser.mockResolvedValue(user("MANAGER"));
    getFileEmployees.mockResolvedValue({ kind: "forbidden" });
    await renderContent();

    expect(screen.getByRole("alert")).toHaveTextContent("Only HR and managers of a team");
  });
});
