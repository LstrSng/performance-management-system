import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EnrollPlanForm } from "@/features/pip/components/enroll-plan-form";
import { PlanningPanel } from "@/features/pip/components/planning-panel";
import { WeekForm } from "@/features/pip/components/week-form";

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const TAKEN = { message: null, fieldErrors: {}, blockers: [] };
const onSave = vi.fn();

beforeEach(() => {
  onSave.mockReset().mockResolvedValue(TAKEN);
});

async function choose(user: ReturnType<typeof userEvent.setup>, label: RegExp, option: string) {
  await user.click(screen.getByRole("combobox", { name: label }));
  await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: option }));
}

describe("EnrollPlanForm", () => {
  const employees = [
    { employeeId: guid(27), name: "Ana Cruz" },
    { employeeId: guid(28), name: "Ben Cruz" },
  ];

  it("enrolls the chosen employee with a title and a reason", async () => {
    const user = userEvent.setup();
    render(<EnrollPlanForm employees={employees} onEnroll={onSave} />);

    await choose(user, /^Employee/, "Ben Cruz");
    await user.type(screen.getByRole("textbox", { name: /^Title/ }), "Release quality plan");
    await user.type(screen.getByRole("textbox", { name: /^Reason for Enrollment/ }), "Defects reached production twice.");
    await user.click(screen.getByRole("button", { name: "Enroll Employee" }));

    expect(onSave).toHaveBeenCalledWith({
      employeeId: guid(28),
      title: "Release quality plan",
      enrollmentReason: "Defects reached production twice.",
      linkedEvaluationSnapshotId: null,
    });
  });

  it("names every missing field and sends nothing", async () => {
    render(<EnrollPlanForm employees={employees} onEnroll={onSave} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Enroll Employee" }));

    expect(await screen.findByText("Choose an employee.")).toBeVisible();
    expect(screen.getAllByText("This field is required.")).toHaveLength(2);
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("WeekForm", () => {
  async function fill(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByRole("textbox", { name: /^Focus/ }), "Defect leakage");
    await user.type(screen.getByRole("textbox", { name: /^Goal/ }), "Add a smoke test gate.");
    await user.type(screen.getByRole("spinbutton", { name: /^Target/ }), "0");
    await user.type(screen.getByRole("textbox", { name: /^Unit/ }), "defect");
    await choose(user, /^Direction/, "Lower is better");
    await user.type(screen.getByLabelText(/^Start Date/), "2026-12-07");
  }

  it("ends the week six days after its start, and sends a target of 0 as a value", async () => {
    const user = userEvent.setup();
    render(<WeekForm sources={[]} onSave={onSave} />);
    await fill(user);

    expect(screen.getByText("Ends on Dec 13, 2026")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Plan Week" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ startDate: "2026-12-07", endDate: "2026-12-13", targetValue: 0, direction: "lower_is_better", sourceId: null }),
    );
  });

  it("asks for the reason of a follow-up week", async () => {
    const user = userEvent.setup();
    render(<WeekForm sources={[]} followUpOf={{ weekId: guid(271), sourceId: guid(261) }} onSave={onSave} />);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Add Follow-up Week" }));

    expect(await screen.findByText("Explain why this follow-up week is needed.")).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("names a missing target instead of sending zero", async () => {
    const user = userEvent.setup();
    render(<WeekForm sources={[]} onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: "Plan Week" }));

    expect(await screen.findByText("Enter a target.")).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("PlanningPanel", () => {
  const source = (sourceId: string, extra: object = {}) => ({
    sourceId,
    frozenActual: 3,
    frozenTarget: 2,
    unit: "count",
    coveredByWeekId: null,
    exclusionReason: null,
    isReferralReviewed: true,
    ...extra,
  });
  const actions = { onActivate: vi.fn(), onExclude: vi.fn(), onRestore: vi.fn(), onReview: vi.fn() };

  beforeEach(() => {
    for (const action of Object.values(actions)) action.mockReset().mockResolvedValue(TAKEN);
  });

  it("lists every reason the plan cannot start", async () => {
    actions.onActivate.mockResolvedValue({
      message: "The plan cannot start yet.",
      fieldErrors: {},
      blockers: ["Plan at least one week.", "Plan a week for this indicator or exclude it."],
    });
    const user = userEvent.setup();
    render(<PlanningPanel state="draft" sources={[]} {...actions} />);

    await user.click(screen.getByRole("button", { name: "Start Plan" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Start Plan" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The plan cannot start yet.");
    expect(within(alert).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Plan at least one week.",
      "Plan a week for this indicator or exclude it.",
    ]);
  });

  it("excludes an open indicator with its reason, restores an excluded one, and reviews a later referral", async () => {
    const user = userEvent.setup();
    render(
      <PlanningPanel
        state="active"
        sources={[source(guid(261)), source(guid(262), { exclusionReason: "Role changed." }), source(guid(263), { coveredByWeekId: guid(271), isReferralReviewed: false })]}
        {...actions}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Exclude Indicator 1" }));
    await user.type(within(await screen.findByRole("dialog")).getByRole("textbox"), "Indicator retired.");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Exclude" }));
    await user.click(screen.getByRole("button", { name: "Restore Indicator 2" }));
    await user.click(screen.getByRole("button", { name: "Mark Indicator 3 Reviewed" }));

    expect(actions.onExclude).toHaveBeenCalledWith(guid(261), { exclusionReason: "Indicator retired." });
    expect(actions.onRestore).toHaveBeenCalledWith(guid(262));
    expect(actions.onReview).toHaveBeenCalledWith(guid(263));
    expect(screen.queryByRole("button", { name: "Start Plan" })).toBeNull();
  });
});
