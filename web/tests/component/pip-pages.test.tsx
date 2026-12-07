import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlanContent } from "@/app/(workspace)/pip/[plan-id]/plan-content";
import { PipContent } from "@/app/(workspace)/pip/pip-content";

const { notFound, getCurrentUser, getPlans, getPlan, getPlanHistory, getScopedEmployees, activatePlan, closePlan } = vi.hoisted(() => ({
  closePlan: vi.fn(),
  activatePlan: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  getCurrentUser: vi.fn(),
  getPlans: vi.fn(),
  getPlan: vi.fn(),
  getPlanHistory: vi.fn(),
  getScopedEmployees: vi.fn(),
}));
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser }));
vi.mock("@/features/pip/services/pip-reader", () => ({ getPlans, getPlan, getPlanHistory, getScopedEmployees }));
vi.mock("@/features/pip/services/pip-actions", () => ({
  enrollPlan: vi.fn(),
  planWeek: vi.fn(),
  updateWeek: vi.fn(),
  excludeSource: vi.fn(),
  restoreSource: vi.fn(),
  reviewReferral: vi.fn(),
  activatePlan,
  acknowledgePlan: vi.fn(),
  saveProgress: vi.fn(),
  returnUpdate: vi.fn(),
  assessWeek: vi.fn(),
  closePlan,
  cancelPlan: vi.fn(),
}));

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const [EMPLOYEE, OTHER] = [guid(27), guid(28)];
const account = (role: "ADMIN" | "MANAGER" | "USER", employeeCode: string | null = null) => ({ userId: "1", email: null, username: role.toLowerCase(), role, employeeCode });
const ok = <Data,>(data: Data) => ({ kind: "ok" as const, data });

const summary = (planId: string, state: string, extra: object = {}) => ({
  planId,
  employeeId: EMPLOYEE,
  origin: "manual" as const,
  state,
  title: `Plan ${planId.slice(-3)}`,
  enrollmentReason: "Below target.",
  isReferralReviewRequired: false,
  completionNote: null,
  cancelReason: null,
  linkedEvaluationSnapshotId: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  acknowledgedAt: null,
  closedAt: null,
  ...extra,
});
const person = (employeeId: string, firstName: string) => ({
  employeeId,
  code: "ITI-003",
  firstName,
  lastName: "Cruz",
  department: "Engineering",
  position: "Engineer",
  status: "active" as const,
  activeCount: 0,
  pastCount: 0,
});
const week = (weekId: string, startDate: string, endDate: string, status: string, extra: object = {}) => ({
  weekId,
  planId: guid(251),
  sourceId: null,
  focus: `Focus ${weekId.slice(-3)}`,
  goalDescription: "Add a smoke test gate.",
  actions: "Write the gate.",
  support: "QA pairing.",
  targetValue: 1,
  unit: "defect",
  direction: "lower_is_better",
  startDate,
  endDate,
  status,
  followUpOfWeekId: null,
  followUpReason: null,
  assessmentReasonMissed: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  update: null,
  assessment: null,
  ...extra,
});
const detail = (extra: object = {}) => ({
  ...summary(guid(251), "active"),
  sources: [
    {
      sourceId: guid(261),
      planId: guid(251),
      cycleId: guid(141),
      indicatorId: guid(62),
      frozenActual: 3,
      frozenTarget: 2,
      direction: "lower_is_better",
      unit: "count",
      score: 2,
      matrixCriteriaJson: null,
      coveredByWeekId: null,
      exclusionReason: "Role changed.",
      isReferralReviewed: true,
    },
  ],
  weeks: [
    week(guid(271), "2026-11-04", "2026-11-10", "completed", {
      update: { updateId: guid(281), weekId: guid(271), employeeId: EMPLOYEE, status: "submitted", progressActual: 1, remarks: "Gate in place.", returnedReason: null, submittedAt: "2026-11-10T00:00:00.000Z", updatedAt: null },
      assessment: { assessmentId: guid(291), weekId: guid(271), updateId: guid(281), outcome: "met", verifiedActual: 1, remarks: "Checked the log.", missedReason: null, assessedAt: "2026-11-11T00:00:00.000Z" },
    }),
    week(guid(272), "2026-12-07", "2026-12-13", "pending"),
  ],
  ...extra,
});
const params = Promise.resolve({ "plan-id": guid(251) });

beforeEach(() => {
  getScopedEmployees.mockResolvedValue(ok([person(EMPLOYEE, "Ana"), person(OTHER, "Ben")]));
  getPlanHistory.mockResolvedValue(ok([]));
});

describe("PipContent", () => {
  it("shows an employee their own plans, with no employee column and no masterlist read", async () => {
    getCurrentUser.mockResolvedValue(account("USER"));
    getPlans.mockResolvedValue(ok([summary(guid(251), "active")]));

    render(await PipContent());

    expect(screen.getByRole("heading", { name: "My Plans" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Plan 251" })).toHaveAttribute("href", `/pip/${guid(251)}`);
    expect(screen.getByText("Active")).toBeVisible();
    expect(screen.queryByRole("columnheader", { name: "Employee" })).toBeNull();
    expect(getScopedEmployees).not.toHaveBeenCalled();
  });

  it("names the employee of each plan for staff, and splits open from closed plans", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN"));
    getPlans.mockResolvedValue(
      ok([summary(guid(251), "draft"), summary(guid(252), "completed", { employeeId: OTHER }), summary(guid(253), "active", { title: null })]),
    );

    render(await PipContent());

    expect(screen.getByRole("tab", { name: /Open/ })).toHaveTextContent("2");
    expect(screen.getAllByRole("link", { name: "Ana Cruz" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Improvement Plan" })).toBeVisible();
    await userEvent.setup().click(screen.getByRole("tab", { name: /Closed/ }));
    expect(screen.getByRole("link", { name: "Ben Cruz" })).toBeVisible();
    expect(screen.getByText("Completed")).toBeVisible();
  });

  it("keeps the list when the masterlist is refused, with a plain name", async () => {
    getCurrentUser.mockResolvedValue(account("MANAGER"));
    getPlans.mockResolvedValue(ok([summary(guid(251), "active")]));
    getScopedEmployees.mockResolvedValue({ kind: "forbidden" });

    render(await PipContent());

    expect(screen.getByRole("link", { name: "Employee" })).toBeVisible();
  });

  it("shows the reason a read stopped, never a raw error", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN"));
    getPlans.mockResolvedValue({ kind: "unavailable" });

    render(await PipContent());

    expect(screen.getByRole("alert")).toHaveTextContent("PIP is unavailable");
  });
});

describe("PlanContent", () => {
  it("shows staff the plan, its excluded indicator, its weeks in order with the update and assessment, and the history", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "staff", plan: { ...detail(), company: "Acme", createdBy: guid(25) } }));
    getPlanHistory.mockResolvedValue(
      ok([{ eventId: guid(901), entityType: "pip_plan", entityId: guid(251), action: "activated", actorId: guid(25), beforeJson: null, afterJson: null, reason: null, idempotencyKey: null, occurredAt: "2026-12-01T01:00:00.000Z" }]),
    );

    render(await PlanContent({ params }));

    expect(screen.getByRole("heading", { level: 2, name: "Plan 251" })).toBeVisible();
    expect(screen.getByText("Ana Cruz")).toBeVisible();
    expect(screen.getByText("Excluded: Role changed.")).toBeVisible();
    const weeks = screen.getAllByRole("article");
    expect(within(weeks[0]!).getByRole("heading", { name: "Focus 271" })).toBeVisible();
    expect(within(weeks[0]!).getByText("Target Met")).toBeVisible();
    expect(within(weeks[0]!).getByText("Gate in place.")).toBeVisible();
    expect(within(weeks[0]!).getByText("Checked the log.")).toBeVisible();
    expect(within(weeks[1]!).getByText("Upcoming")).toBeVisible();
    expect(screen.getByRole("heading", { name: "History" })).toBeVisible();
    expect(screen.getByText("Plan started")).toBeVisible();
  });

  it("shows the employee the same plan with no history and no masterlist read", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "employee", plan: detail() }));

    render(await PlanContent({ params }));

    expect(screen.getByRole("heading", { level: 2, name: "Plan 251" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "History" })).toBeNull();
    expect(getPlanHistory).not.toHaveBeenCalled();
    expect(getScopedEmployees).not.toHaveBeenCalled();
  });

  it("answers 404 for a plan that the caller may not see", async () => {
    getPlan.mockResolvedValue({ kind: "not_found" });
    await expect(PlanContent({ params })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("the planning tools of staff", () => {
  it("offers enrollment of an active employee of the scope, never the caller", async () => {
    getCurrentUser.mockResolvedValue(account("ADMIN", "ITI-001"));
    getPlans.mockResolvedValue(ok([]));
    getScopedEmployees.mockResolvedValue(
      ok([
        { ...person(EMPLOYEE, "Ana"), code: "ITI-003" },
        { ...person(OTHER, "Ben"), code: "ITI-004", status: "inactive" },
        { ...person(guid(25), "Self"), code: "ITI-001" },
      ]),
    );
    const user = userEvent.setup();

    render(await PipContent());

    expect(screen.getByRole("heading", { name: "Enroll an Employee" })).toBeVisible();
    await user.click(screen.getByRole("combobox", { name: /^Employee/ }));
    expect(within(await screen.findByRole("listbox")).getAllByRole("option").map((option) => option.textContent)).toEqual(["Ana Cruz"]);
  });

  it("gives an employee no enrollment form", async () => {
    getCurrentUser.mockResolvedValue(account("USER"));
    getPlans.mockResolvedValue(ok([]));

    render(await PipContent());

    expect(screen.queryByRole("heading", { name: "Enroll an Employee" })).toBeNull();
  });

  it("plans a draft: planning panel, a form for a new week, and an edit of each week", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "staff", plan: { ...detail({ state: "draft" }), company: "Acme", createdBy: guid(25) } }));

    render(await PlanContent({ params }));

    expect(screen.getByRole("heading", { name: "Planning" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Start Plan" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Plan a Week" })).toBeVisible();
    expect(screen.getAllByText("Edit Week")).toHaveLength(2);
    expect(screen.queryByText("Add a Follow-up Week")).toBeNull();
  });

  it("continues an active plan with a follow-up of each latest week, and edits no week", async () => {
    const weeks = detail().weeks;
    const chained = [weeks[0]!, { ...weeks[1]!, followUpOfWeekId: weeks[0]!.weekId }];
    getPlan.mockResolvedValue(ok({ viewer: "staff", plan: { ...detail({ weeks: chained }), company: "Acme", createdBy: guid(25) } }));

    render(await PlanContent({ params }));

    expect(screen.getAllByText("Add a Follow-up Week")).toHaveLength(1);
    expect(screen.queryByText("Edit Week")).toBeNull();
    expect(screen.queryByRole("button", { name: "Start Plan" })).toBeNull();
  });

  it("shows the employee no planning tool", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "employee", plan: detail({ state: "active" }) }));

    render(await PlanContent({ params }));

    expect(screen.queryByRole("heading", { name: "Planning" })).toBeNull();
    expect(screen.queryByText("Add a Follow-up Week")).toBeNull();
  });
});

describe("progress and outcomes on the detail", () => {
  const submitted = { updateId: guid(282), weekId: guid(273), employeeId: EMPLOYEE, status: "submitted", progressActual: 2, remarks: "Done.", returnedReason: null, submittedAt: "2026-11-30T00:00:00.000Z", updatedAt: null };
  // Today is 2026-12-05: week 273 has ended with a submitted update, week 274 runs until 12-07.
  const runningWeeks = () => [
    week(guid(273), "2026-11-24", "2026-11-30", "active", { update: submitted }),
    week(guid(274), "2026-12-01", "2026-12-07", "active"),
  ];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T02:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lets the employee acknowledge, and report on a started week that is not submitted", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "employee", plan: detail({ sources: [], weeks: runningWeeks() }) }));

    render(await PlanContent({ params }));

    expect(screen.getByRole("button", { name: "Acknowledge Plan" })).toBeVisible();
    expect(screen.getAllByText("Report Progress")).toHaveLength(1);
    expect(screen.queryByText("Assess Week")).toBeNull();
  });

  it("lets staff return and assess an ended week, and end the plan", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "staff", plan: { ...detail({ sources: [], weeks: runningWeeks() }), company: "Acme", createdBy: guid(25) } }));

    render(await PlanContent({ params }));

    expect(screen.getAllByRole("button", { name: "Return Update" })).toHaveLength(1);
    expect(screen.getAllByText("Assess Week", { selector: "summary" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Close Plan" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Cancel Plan" })).toBeVisible();
    expect(screen.queryByText("Report Progress")).toBeNull();
  });

  it("shows a closed plan with no action", async () => {
    getPlan.mockResolvedValue(ok({ viewer: "staff", plan: { ...detail({ state: "completed" }), company: "Acme", createdBy: guid(25) } }));

    render(await PlanContent({ params }));

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/Assess Week|Add a Follow-up Week|Edit Week/)).toBeNull();
  });
});

describe("the planning panel after a change", () => {
  const staffPlan = (extra: object) => ({ viewer: "staff", plan: { ...detail(extra), company: "Acme", createdBy: guid(25) } });

  it("drops an old blocker alert once the plan it was about has changed", async () => {
    activatePlan.mockResolvedValue({ message: "The plan cannot start yet.", fieldErrors: {}, blockers: ["Plan at least one week."] });
    getPlan.mockResolvedValue(ok(staffPlan({ state: "draft", weeks: [] })));
    const user = userEvent.setup();
    const { rerender } = render(await PlanContent({ params }));

    await user.click(screen.getByRole("button", { name: "Start Plan" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Start Plan" }));
    expect(await screen.findByText("Plan at least one week.")).toBeVisible();

    // The week form saved a week, and the page read the plan again.
    getPlan.mockResolvedValue(ok(staffPlan({ state: "draft" })));
    rerender(await PlanContent({ params }));

    expect(screen.queryByText("Plan at least one week.")).toBeNull();
  });

  it("shows no empty planning section on an active plan with no indicator", async () => {
    getPlan.mockResolvedValue(ok(staffPlan({ sources: [] })));

    render(await PlanContent({ params }));

    expect(screen.queryByRole("heading", { name: "Planning" })).toBeNull();
    expect(screen.getByRole("button", { name: "Close Plan" })).toBeVisible();
  });
});

describe("the outcome panel after a change", () => {
  it("drops an old close blocker once the week it named is assessed", async () => {
    const assessment = { assessmentId: guid(292), weekId: guid(272), updateId: null, assessorId: guid(26), outcome: "met", verifiedActual: 2, remarks: "Checked.", missedReason: null, assessedAt: "2026-12-14T00:00:00.000Z" };
    const staffPlan = (secondAssessment: object | null) => {
      const weeks = detail().weeks;
      return { viewer: "staff", plan: { ...detail({ sources: [], weeks: [weeks[0]!, { ...weeks[1]!, assessment: secondAssessment }] }), company: "Acme", createdBy: guid(25) } };
    };
    closePlan.mockResolvedValue({ message: "The plan cannot close yet.", fieldErrors: {}, blockers: ["Assess the week of 2026-12-07 to 2026-12-13."] });
    getPlan.mockResolvedValue(ok(staffPlan(null)));
    const user = userEvent.setup();
    const { rerender } = render(await PlanContent({ params }));

    await user.click(screen.getByRole("button", { name: "Close Plan" }));
    await user.type(within(await screen.findByRole("dialog")).getByRole("textbox"), "Done.");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close Plan" }));
    expect(await screen.findByText("Assess the week of 2026-12-07 to 2026-12-13.")).toBeVisible();

    getPlan.mockResolvedValue(ok(staffPlan(assessment)));
    rerender(await PlanContent({ params }));

    expect(screen.queryByText("Assess the week of 2026-12-07 to 2026-12-13.")).toBeNull();
  });
});
