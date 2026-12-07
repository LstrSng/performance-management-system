import { createApiError } from "@pms/shared-types";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "token" }) }),
}));
const refresh = vi.fn();
vi.mock("next/cache", () => ({ refresh: () => refresh() }));
vi.mock("@/api/api-url", () => ({ getApiUrl: (path: string) => `http://api.test/${path}` }));

/** Answers like axios: a status that `validateStatus` refuses throws, as a real request does. */
const { answer, sent, reply } = vi.hoisted(() => {
  const answer = vi.fn<() => { status: number; data: unknown }>();
  const sent = vi.fn();
  const reply =
    (method: string) =>
    async (url: string, ...rest: [{ validateStatus: (status: number) => boolean }] | [unknown, { validateStatus: (status: number) => boolean }]) => {
      const config = rest.length === 1 ? rest[0] : rest[1];
      sent(method, url, rest.length === 2 ? rest[0] : undefined);
      const response = answer();
      if (!config.validateStatus(response.status)) throw new Error(`Request failed with status code ${response.status}`);
      return response;
    };
  return { answer, sent, reply };
});
vi.mock("@/api/api-client", () => ({
  apiClient: { post: reply("POST"), put: reply("PUT"), delete: reply("DELETE"), get: reply("GET") },
}));

import {
  acknowledgePlan,
  activatePlan,
  assessWeek,
  cancelPlan,
  closePlan,
  enrollPlan,
  excludeSource,
  planWeek,
  restoreSource,
  returnUpdate,
  reviewReferral,
  saveProgress,
  updateWeek,
} from "@/features/pip/services/pip-actions";

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const TAKEN = { message: null, fieldErrors: {}, blockers: [] };
const week = {
  focus: "Defect leakage",
  goalDescription: "Add a gate.",
  actions: null,
  support: null,
  targetValue: 1,
  unit: "defect",
  direction: "lower_is_better",
  startDate: "2026-12-07",
  endDate: "2026-12-13",
  sourceId: null,
  followUpOfWeekId: null,
  followUpReason: null,
};

beforeEach(() => {
  refresh.mockReset();
  answer.mockReset();
  sent.mockReset();
});

describe("the PIP planning actions", () => {
  it("take the 201 of a new plan and of a new week as a success, and read the page again", async () => {
    answer.mockReturnValue({ status: 201, data: { planId: guid(251) } });
    expect(await enrollPlan({ employeeId: guid(27), title: "Quality plan", enrollmentReason: "Below target.", linkedEvaluationSnapshotId: null })).toEqual(
      TAKEN,
    );
    expect(await planWeek(guid(251), week)).toEqual(TAKEN);
    expect(sent.mock.calls.map(([method, url]) => `${method} ${url}`)).toEqual([
      "POST http://api.test/pip-plans",
      `POST http://api.test/pip-plans/${guid(251)}/weeks`,
    ]);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("send each change to its route, answered 200", async () => {
    answer.mockReturnValue({ status: 200, data: {} });
    await updateWeek(guid(271), week);
    await excludeSource(guid(261), { exclusionReason: "Role changed." });
    await restoreSource(guid(261));
    await reviewReferral(guid(261));
    await activatePlan(guid(251));

    expect(sent.mock.calls.map(([method, url]) => `${method} ${url}`)).toEqual([
      `PUT http://api.test/pip-weeks/${guid(271)}`,
      `POST http://api.test/pip-sources/${guid(261)}/exclusion`,
      `DELETE http://api.test/pip-sources/${guid(261)}/exclusion`,
      `POST http://api.test/pip-sources/${guid(261)}/referral-review`,
      `POST http://api.test/pip-plans/${guid(251)}/activation`,
    ]);
    expect(refresh).toHaveBeenCalledTimes(5);
  });

  it("list every blocker of an activation, which the API names by field", async () => {
    answer.mockReturnValue({
      status: 422,
      data: createApiError({
        status: 422,
        message: "The plan cannot start yet.",
        correlationId: "c-1",
        details: [
          { field: "weeks", code: "NO_WEEK", message: "Plan at least one week." },
          { field: `sources.${guid(261)}`, code: "NOT_COVERED", message: "Plan a week for this indicator or exclude it." },
        ],
      }),
    });

    expect(await activatePlan(guid(251))).toEqual({
      message: "The plan cannot start yet.",
      fieldErrors: {},
      blockers: ["Plan at least one week.", "Plan a week for this indicator or exclude it."],
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("put a field error of a form under its field, and refuse a bad body before any request", async () => {
    answer.mockReturnValue({
      status: 422,
      data: createApiError({
        status: 422,
        message: "A plan week cannot overlap another week of the plan.",
        correlationId: "c-2",
        details: [{ field: "startDate", code: "INVALID", message: "Overlaps." }],
      }),
    });
    expect(await planWeek(guid(251), week)).toEqual({
      message: "A plan week cannot overlap another week of the plan.",
      fieldErrors: { startDate: "Overlaps." },
      blockers: [],
    });

    expect((await planWeek(guid(251), { ...week, endDate: "2026-12-20" })).message).toBe("Check what you entered and try again.");
    expect((await activatePlan("not-a-guid")).message).toBe("This plan was not found.");
    expect(sent).toHaveBeenCalledTimes(1);
  });
});

describe("the PIP progress and outcome actions", () => {
  it("send each one to its route, answered 200", async () => {
    answer.mockReturnValue({ status: 200, data: {} });
    await acknowledgePlan(guid(251));
    await saveProgress(guid(271), { progressActual: 2, remarks: "Half.", isFinal: false });
    await returnUpdate(guid(271), { returnedReason: "Attach the log." });
    await assessWeek(guid(271), { verifiedActual: 0, remarks: "Checked.", missedReason: null });
    await closePlan(guid(251), { completionNote: "All weeks met." });
    await cancelPlan(guid(251), { cancelReason: "Enrolled by mistake." });

    expect(sent.mock.calls.map(([method, url, body]) => [`${method} ${url}`, body])).toEqual([
      [`POST http://api.test/pip-plans/${guid(251)}/acknowledgement`, {}],
      [`PUT http://api.test/pip-weeks/${guid(271)}/progress`, { progressActual: 2, remarks: "Half.", isFinal: false }],
      [`POST http://api.test/pip-weeks/${guid(271)}/return`, { returnedReason: "Attach the log." }],
      [`POST http://api.test/pip-weeks/${guid(271)}/assess`, { verifiedActual: 0, remarks: "Checked.", missedReason: null }],
      [`POST http://api.test/pip-plans/${guid(251)}/close`, { completionNote: "All weeks met." }],
      [`POST http://api.test/pip-plans/${guid(251)}/cancel`, { cancelReason: "Enrolled by mistake." }],
    ]);
    expect(refresh).toHaveBeenCalledTimes(6);
  });

  it("list every blocker of a closure", async () => {
    answer.mockReturnValue({
      status: 422,
      data: createApiError({
        status: 422,
        message: "The plan cannot close yet.",
        correlationId: "c-3",
        details: [{ field: `weeks.${guid(271)}`, code: "WEEK_NOT_ASSESSED", message: "Assess this week." }],
      }),
    });
    expect(await closePlan(guid(251), { completionNote: "Too early." })).toEqual({
      message: "The plan cannot close yet.",
      fieldErrors: {},
      blockers: ["Assess this week."],
    });
  });

  it("refuse a body that the shared schema refuses, before any request", async () => {
    expect((await saveProgress(guid(271), { progressActual: -1, remarks: "x", isFinal: true })).message).toBe("Check what you entered and try again.");
    expect((await cancelPlan(guid(251), { cancelReason: " " })).message).toBe("Check what you entered and try again.");
    expect(sent).not.toHaveBeenCalled();
  });
});
