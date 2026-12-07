import { describe, expect, it } from "vitest";

import { planListSchema, planViewSchema } from "@/features/pip/services/pip-reader";

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

const staffRow = {
  planId: guid(251),
  employeeId: guid(27),
  company: "Acme",
  origin: "manual",
  state: "active",
  title: "Quality plan",
  enrollmentReason: "Below target.",
  isReferralReviewRequired: false,
  completionNote: null,
  cancelReason: null,
  linkedEvaluationSnapshotId: null,
  createdBy: guid(25),
  createdAt: "2026-12-01T00:00:00.000Z",
  acknowledgedAt: null,
  closedAt: null,
};
/** The caller's own plan: the API leaves out the company and the author. */
const subjectRow = Object.fromEntries(Object.entries(staffRow).filter(([key]) => key !== "company" && key !== "createdBy"));
const assessment = {
  assessmentId: guid(291),
  weekId: guid(271),
  updateId: null,
  assessorId: guid(26),
  outcome: "met",
  verifiedActual: "1",
  remarks: "Checked.",
  missedReason: null,
  assessedAt: "2026-11-11T00:00:00.000Z",
};
const week = {
  weekId: guid(271),
  planId: guid(251),
  sourceId: null,
  focus: "Defect leakage",
  goalDescription: "Add a gate.",
  actions: null,
  support: null,
  targetValue: "1",
  unit: "defect",
  direction: "lower_is_better",
  startDate: "2026-11-04",
  endDate: "2026-11-10",
  status: "completed",
  followUpOfWeekId: null,
  followUpReason: null,
  assessmentReasonMissed: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  update: null,
};

describe("the PIP reader", () => {
  it("reads a list that mixes staff rows and the caller's own plan", () => {
    const parsed = planListSchema.safeParse([staffRow, subjectRow]);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.map((row) => row.planId)).toEqual([guid(251), guid(251)]);
  });

  it("chooses the staff view when the API sends the company, and the employee view when it does not", () => {
    const staff = planViewSchema.parse({ ...staffRow, sources: [], weeks: [{ ...week, assessment }] });
    const employee = planViewSchema.parse({
      ...subjectRow,
      sources: [],
      weeks: [{ ...week, assessment: { ...assessment, assessorId: undefined } }],
    });

    expect(staff.viewer).toBe("staff");
    expect(employee.viewer).toBe("employee");
  });

  it("refuses a staff body that breaks its contract, instead of showing it as the employee view", () => {
    // `createdBy` is staff only: the employee schema would drop it and accept the rest.
    const broken = { ...staffRow, createdBy: "not-a-guid", sources: [], weeks: [] };
    expect(planViewSchema.safeParse(broken).success).toBe(false);
  });
});
