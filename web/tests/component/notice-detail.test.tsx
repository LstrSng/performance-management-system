import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { NteNoticeForSubjectDto } from "@pms/shared-types";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NoticeDetail, type NoticeDetailProps } from "@/features/employee-files/components/notice-detail";

const TAKEN = { message: null, fieldErrors: {} };
const ID = "00000000-0000-0000-0000-000000000231";

function notice(overrides: Partial<NteNoticeForSubjectDto> = {}): NteNoticeForSubjectDto {
  return {
    noticeId: ID,
    employeeId: "00000000-0000-0000-0000-000000000027",
    category: "conduct",
    subject: "Unapproved overtime",
    body: "You logged overtime without approval.",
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
    ...overrides,
  };
}

const actions = {
  onIssue: vi.fn(),
  onClose: vi.fn(),
  onCancel: vi.fn(),
  onRespond: vi.fn(),
  onRead: vi.fn(),
};

function renderDetail(props: Partial<NoticeDetailProps> = {}) {
  render(<NoticeDetail notice={notice()} viewer="hr" today="2026-12-05" history={[]} {...actions} {...props} />);
}

beforeEach(() => {
  for (const action of Object.values(actions)) action.mockReset().mockResolvedValue(TAKEN);
});

describe("NoticeDetail", () => {
  it("shows the notice with its status as a word", () => {
    renderDetail();

    expect(screen.getByRole("heading", { name: "Unapproved overtime" })).toBeVisible();
    expect(screen.getByText("Issued")).toBeVisible();
    expect(screen.getByText("You logged overtime without approval.")).toBeVisible();
  });

  it("lets HR issue a draft after a confirmation", async () => {
    renderDetail({ notice: notice({ status: "draft", issuedAt: null }) });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Issue Notice" }));
    await user.click(await screen.findByRole("button", { name: "Issue" }));

    await waitFor(() => expect(actions.onIssue).toHaveBeenCalledTimes(1));
  });

  it("asks HR for an exception reason to close before the deadline passes", async () => {
    renderDetail();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Close Notice" }));
    await user.type(await screen.findByRole("textbox", { name: "Reason for early closure" }), "Settled in a meeting");
    await user.click(screen.getByRole("button", { name: "Close Early" }));

    await waitFor(() => expect(actions.onClose).toHaveBeenCalledWith({ earlyCloseReason: "Settled in a meeting" }));
  });

  it("closes after the deadline day with a plain confirmation", async () => {
    renderDetail({ notice: notice({ explanationDeadline: "2026-12-04" }) });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Close Notice" }));
    const dialog = within(await screen.findByRole("alertdialog", { name: "Close this notice?" }));
    await user.click(dialog.getByRole("button", { name: "Close Notice" }));

    await waitFor(() => expect(actions.onClose).toHaveBeenCalledWith({}));
  });

  it("cancels with a reason", async () => {
    renderDetail();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancel Notice" }));
    await user.type(await screen.findByRole("textbox", { name: "Reason for cancellation" }), "Wrong employee");
    await user.click(screen.getByRole("button", { name: "Cancel Notice" , hidden: false }));

    await waitFor(() => expect(actions.onCancel).toHaveBeenCalledWith({ cancelReason: "Wrong employee" }));
  });

  it("shows the reason of a refusal", async () => {
    actions.onIssue.mockResolvedValue({ message: "The employee left the company.", fieldErrors: {} });
    renderDetail({ notice: notice({ status: "draft", issuedAt: null }) });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Issue Notice" }));
    await user.click(await screen.findByRole("button", { name: "Issue" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The employee left the company.");
  });

  it("records the opening once and takes one explanation from the employee", async () => {
    renderDetail({ viewer: "employee" });
    const user = userEvent.setup();

    await waitFor(() => expect(actions.onRead).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: "Close Notice" })).toBeNull();
    await user.type(screen.getByRole("textbox", { name: "Your explanation" }), "I was asked to stay.");
    await user.click(screen.getByRole("button", { name: "Submit Explanation" }));
    await user.click(await screen.findByRole("button", { name: "Submit" }));

    await waitFor(() => expect(actions.onRespond).toHaveBeenCalledWith({ explanationText: "I was asked to stay." }));
  });

  it("asks the employee for an explanation before it sends", async () => {
    renderDetail({ viewer: "employee" });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Submit Explanation" }));

    expect(await screen.findByText("Write your explanation.")).toBeVisible();
    expect(actions.onRespond).not.toHaveBeenCalled();
  });

  it("gives a manager the notice to read, with no action", () => {
    renderDetail({ viewer: "manager", notice: notice({ status: "responded", explanationText: "My side." }) });

    expect(screen.getByText("My side.")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
    expect(actions.onRead).not.toHaveBeenCalled();
  });

  it("shows the reason of an early closure", () => {
    renderDetail({ notice: notice({ status: "closed", earlyCloseReason: "Settled in a meeting", closedAt: "2026-12-05T02:00:00.000Z" }) });

    expect(screen.getByText("Settled in a meeting")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Close Notice" })).toBeNull();
  });
});
