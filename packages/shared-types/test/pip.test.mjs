import assert from "node:assert/strict";
import { test } from "node:test";

import * as shared from "../dist/index.js";

const guid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const BAD = "a\u0000b";
const paths = (result) =>
  result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

const week = {
  focus: "Defect leakage",
  goalDescription: "Add a smoke test gate.",
  targetValue: 1,
  unit: "defect",
  direction: "lower_is_better",
  startDate: "2026-12-07",
  endDate: "2026-12-13",
};

test("a manual plan needs a title and a reason (Pip-003)", () => {
  const plan = {
    employeeId: guid(27),
    title: "Quality plan",
    enrollmentReason: "Two releases with defects.",
  };
  // Weeks are planned through their own route; a plan may link a released result.
  assert.deepEqual(shared.createManualPlanRequestSchema.parse(plan), {
    ...plan,
    linkedEvaluationSnapshotId: null,
  });
  assert.equal(
    shared.createManualPlanRequestSchema.parse({
      ...plan,
      linkedEvaluationSnapshotId: guid(171),
    }).linkedEvaluationSnapshotId,
    guid(171),
  );
  assert.deepEqual(
    paths(
      shared.createManualPlanRequestSchema.safeParse({
        ...plan,
        linkedEvaluationSnapshotId: "171",
      }),
    ),
    ["linkedEvaluationSnapshotId"],
  );
  assert.deepEqual(
    paths(
      shared.createManualPlanRequestSchema.safeParse({ employeeId: guid(27) }),
    ),
    ["title", "enrollmentReason"],
  );
  assert.deepEqual(
    paths(
      shared.createManualPlanRequestSchema.safeParse({
        ...plan,
        title: " ",
        enrollmentReason: BAD,
      }),
    ),
    ["title", "enrollmentReason"],
  );
});

test("a plan week takes its actions and support, and still runs for exactly 7 days (Pip-006)", () => {
  const parsed = shared.planWeekRequestSchema.parse({
    ...week,
    actions: "Write the gate.",
    support: "QA pairing.",
  });
  assert.equal(parsed.actions, "Write the gate.");
  assert.equal(parsed.support, "QA pairing.");
  assert.equal(shared.planWeekRequestSchema.parse(week).actions, null);
  assert.deepEqual(
    paths(
      shared.planWeekRequestSchema.safeParse({
        ...week,
        endDate: "2026-12-14",
      }),
    ),
    ["endDate"],
  );
  assert.deepEqual(
    paths(shared.planWeekRequestSchema.safeParse({ ...week, focus: BAD })),
    ["focus"],
  );
});

test("an assessment sends no outcome: the server derives it, and a verified actual is always required (Pip-010)", () => {
  const parsed = shared.assessPlanWeekRequestSchema.parse({
    outcome: "met",
    verifiedActual: 0,
    remarks: "Checked against the release log.",
  });
  assert.equal("outcome" in parsed, false);
  // A real zero is a value, not a gap.
  assert.equal(parsed.verifiedActual, 0);
  assert.equal(parsed.missedReason, null);
  assert.deepEqual(
    paths(
      shared.assessPlanWeekRequestSchema.safeParse({ remarks: "No value." }),
    ),
    ["verifiedActual"],
  );
  assert.deepEqual(
    paths(
      shared.assessPlanWeekRequestSchema.safeParse({
        verifiedActual: null,
        remarks: "No value.",
      }),
    ),
    ["verifiedActual"],
  );
});

test("weekly progress is one request that saves a draft or submits it (Pip-009)", () => {
  const draft = shared.planWeekProgressRequestSchema.parse({
    progressActual: 2,
    remarks: "Half done.",
    isFinal: false,
  });
  assert.equal(draft.isFinal, false);
  assert.deepEqual(
    paths(
      shared.planWeekProgressRequestSchema.safeParse({
        progressActual: 2,
        remarks: "Half done.",
      }),
    ),
    ["isFinal"],
  );
  assert.deepEqual(
    paths(
      shared.planWeekProgressRequestSchema.safeParse({
        progressActual: -1,
        remarks: BAD,
        isFinal: true,
      }),
    ),
    ["progressActual", "remarks"],
  );
});

test("a closure sends only its note: the outcome follows the assessed weeks (Pip-011, Pip-012)", () => {
  const parsed = shared.closePlanRequestSchema.parse({
    outcome: "completed",
    completionNote: "All weeks met.",
  });
  assert.deepEqual(parsed, { completionNote: "All weeks met." });
  assert.deepEqual(
    paths(shared.closePlanRequestSchema.safeParse({ completionNote: " " })),
    ["completionNote"],
  );
});

const planRow = {
  planId: guid(251),
  employeeId: guid(27),
  company: "Acme",
  origin: "manual",
  state: "active",
  title: null,
  enrollmentReason: null,
  isReferralReviewRequired: false,
  completionNote: null,
  cancelReason: null,
  linkedEvaluationSnapshotId: null,
  createdBy: guid(25),
  createdAt: "2026-12-01T00:00:00.000Z",
  acknowledgedAt: null,
  closedAt: null,
};
const weekRow = {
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
};
const assessmentRow = {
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

test("a plan detail embeds its sources and each week with one update and one assessment, or null", () => {
  const detail = {
    ...planRow,
    sources: [],
    weeks: [
      { ...weekRow, update: null, assessment: assessmentRow },
      { ...weekRow, weekId: guid(272), update: null, assessment: null },
    ],
  };
  const parsed = shared.improvementPlanDtoSchema.parse(detail);
  assert.equal(parsed.weeks[0].assessment.assessorId, guid(26));
  assert.equal(parsed.weeks[1].assessment, null);
  assert.deepEqual(
    paths(
      shared.improvementPlanDtoSchema.safeParse({ ...planRow, sources: [] }),
    ),
    ["weeks"],
  );
});

test("the employee reads a plan with no company, no author, and no assessor", () => {
  const summary = shared.improvementPlanSummaryForSubjectSchema.parse(planRow);
  assert.equal("company" in summary, false);
  assert.equal("createdBy" in summary, false);
  const detail = shared.improvementPlanForSubjectSchema.parse({
    ...planRow,
    sources: [],
    weeks: [{ ...weekRow, update: null, assessment: assessmentRow }],
  });
  assert.equal("company" in detail, false);
  assert.equal("createdBy" in detail, false);
  assert.equal("assessorId" in detail.weeks[0].assessment, false);
  assert.equal(detail.weeks[0].assessment.outcome, "met");
});

test("a follow-up week names its reason (Pip-011)", () => {
  const followUp = {
    ...week,
    sourceId: guid(261),
    followUpOfWeekId: guid(271),
  };
  assert.deepEqual(paths(shared.planWeekRequestSchema.safeParse(followUp)), [
    "followUpReason",
  ]);
  assert.deepEqual(
    paths(
      shared.planWeekRequestSchema.safeParse({
        ...followUp,
        followUpReason: " ",
      }),
    ),
    ["followUpReason"],
  );
  assert.equal(
    shared.planWeekRequestSchema.parse({
      ...followUp,
      followUpReason: "Missed the target.",
    }).followUpReason,
    "Missed the target.",
  );
});

test("an exclusion names only its reason: the source is in the path (Pip-007)", () => {
  assert.deepEqual(
    shared.excludeIndicatorRequestSchema.parse({
      sourceId: guid(261),
      exclusionReason: "Role changed.",
    }),
    { exclusionReason: "Role changed." },
  );
  assert.deepEqual(
    paths(
      shared.excludeIndicatorRequestSchema.safeParse({ exclusionReason: BAD }),
    ),
    ["exclusionReason"],
  );
});

test("a plan week names its target: the server derives the outcome from it (Pip-006, Pip-010)", () => {
  const { targetValue: _target, ...noTarget } = week;
  assert.deepEqual(paths(shared.planWeekRequestSchema.safeParse(noTarget)), [
    "targetValue",
  ]);
  assert.deepEqual(
    paths(
      shared.planWeekRequestSchema.safeParse({ ...week, targetValue: null }),
    ),
    ["targetValue"],
  );
  assert.equal(
    shared.planWeekRequestSchema.parse({ ...week, targetValue: 0 }).targetValue,
    0,
  );
});

test("a returned update names its reason (Pip-009)", () => {
  assert.deepEqual(
    shared.returnPlanWeekRequestSchema.parse({
      returnedReason: "Attach the log.",
    }),
    { returnedReason: "Attach the log." },
  );
  assert.deepEqual(
    paths(
      shared.returnPlanWeekRequestSchema.safeParse({ returnedReason: " " }),
    ),
    ["returnedReason"],
  );
});
