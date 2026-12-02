import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewDetailDto } from "@pms/shared-types";
import ReviewPage from "@/app/(workspace)/reviews/[assignment-id]/page";
import { ReviewContent } from "@/app/(workspace)/reviews/[assignment-id]/review-content";
import { accomplishmentDetail, DEFECTS, SPRINT } from "../utils/accomplishment";

const { push, notFound, getCurrentUser, getReview, saveReviewDraft, submitReview, getAccomplishment, getResult } = vi.hoisted(() => ({
  getAccomplishment: vi.fn(),
  getResult: vi.fn(),
  push: vi.fn(),
  notFound: vi.fn(),
  getCurrentUser: vi.fn(),
  getReview: vi.fn(),
  saveReviewDraft: vi.fn(),
  submitReview: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), notFound }));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser }));
vi.mock("@/features/review-cycles/services/review-cycle-reader", () => ({ getReview }));
vi.mock("@/features/position-goals/services/accomplishment-reader", () => ({ getAccomplishment }));
vi.mock("@/features/review-cycles/services/result-reader", () => ({ getResult }));
vi.mock("@/features/review-cycles/services/review-response", () => ({
  saveReviewDraft: async (...args: unknown[]) => saveReviewDraft(...args),
  submitReview: async (...args: unknown[]) => submitReview(...args),
}));

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const ID = guid(301);
const CYCLE_ID = guid(141);
const QUESTION = guid(131);

const review = (change: Partial<ReviewDetailDto> = {}): ReviewDetailDto => ({
  assignmentId: ID,
  cycleId: CYCLE_ID,
  cycleName: "ZZ demo",
  cycleState: "active",
  subjectName: "Iging UserDotTech",
  subjectPosition: "Software Engineer",
  subjectDepartment: "IT",
  isAssignedToCaller: false,
  evaluationType: "both",
  evaluatorName: "Iging ManagerDotTech",
  perspective: "manager",
  state: "not_started",
  deadline: "2026-12-11T15:59:59.000Z",
  isOverdue: false,
  canEdit: true,
  isRestricted: false,
  waitingFor: null,
  sections: [
    {
      sectionId: guid(121),
      title: "Collaboration",
      questions: [{ questionId: QUESTION, prompt: "Tell us more", questionType: "paragraph", isRequired: false, allowNotObserved: false, options: [] }],
    },
  ],
  response: null,
  reopenReason: null,
  history: [],
  stages: [],
  goals: null,
  template: { name: "Quarterly Performance", description: "Reflect on observable behaviors.", version: 2 },
  ...change,
});

async function renderContent(search: Record<string, string> = {}) {
  render(<>{await ReviewContent({ params: Promise.resolve({ "assignment-id": ID }), searchParams: Promise.resolve(search) })}</>);
}

beforeEach(() => {
  for (const mock of [push, notFound, getCurrentUser, getReview, saveReviewDraft, submitReview, getAccomplishment, getResult]) mock.mockReset();
  getResult.mockResolvedValue({ kind: "not_found" });
  getAccomplishment.mockResolvedValue({ kind: "unavailable" });
  getCurrentUser.mockResolvedValue({ role: "ADMIN" });
  getReview.mockResolvedValue({ kind: "ok", data: review() });
  saveReviewDraft.mockResolvedValue({ message: null, fieldErrors: {} });
});

describe("ReviewContent", () => {
  it("says who is reviewed, by whom, in which cycle and stage, until when, and where it stands", async () => {
    await renderContent();

    expect(getReview).toHaveBeenCalledWith(ID);
    for (const words of ["Iging UserDotTech", "Iging ManagerDotTech", "ZZ demo", "Manager", "Dec 11, 2026", "Not Started"]) {
      expect(screen.getByText(words)).toBeTruthy();
    }
    expect(screen.queryByText("Overdue")).toBeNull();
    expect(screen.getByRole("textbox", { name: /Tell us more/ })).toBeTruthy();
  });

  it("names the assessment and the employee under the heading", async () => {
    await renderContent();

    expect(screen.getByRole("heading", { level: 1, name: "Review Details" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toBe("Manager Assessment · Iging UserDotTech");
  });

  // The design draws no name, version, or description of the template over the questions.
  it("writes the questions card with no template name or description", async () => {
    await renderContent();

    const card = within(screen.getByRole("region", { name: "Behavioral Performance" }));
    expect(card.getByRole("button", { name: /Collaboration/ })).toBeTruthy();
    for (const words of ["Quarterly Performance", "v2", "Reflect on observable behaviors."]) expect(screen.queryByText(words)).toBeNull();
  });

  it("shows the position and the department of the employee in the summary", async () => {
    await renderContent();

    const summary = within(screen.getByRole("region", { name: "Review summary" }));
    expect(summary.getByText("Software Engineer")).toBeTruthy();
    expect(summary.getByText("IT")).toBeTruthy();
  });

  it("puts the way back first, above the summary and the questions", async () => {
    await renderContent();

    const back = screen.getByRole("button", { name: "Back to Reviews" });
    const summary = screen.getByRole("region", { name: "Review summary" });
    expect(back.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("says Overdue as a word", async () => {
    getReview.mockResolvedValue({ kind: "ok", data: review({ isOverdue: true }) });

    await renderContent();

    expect(screen.getByText("Overdue")).toBeTruthy();
  });

  it("fills the form with the saved draft, and saves for this review", async () => {
    const answer = { questionId: QUESTION, score: null, writtenAnswer: "Steady.", optionId: null, isNotObserved: false };
    getReview.mockResolvedValue({
      kind: "ok",
      data: review({ state: "in_progress", response: { version: 1, status: "draft", submittedAt: null, answers: [answer], writtenFeedback: null } }),
    });

    await renderContent();
    expect((screen.getByRole("textbox", { name: /Tell us more/ }) as HTMLTextAreaElement).value).toBe("Steady.");
    await userEvent.setup().click(screen.getByRole("button", { name: "Save as Draft" }));

    expect(saveReviewDraft).toHaveBeenCalledWith(ID, { answers: [answer], writtenFeedback: "" });
  });

  it.each([
    ["a locked review", { state: "locked", canEdit: false, waitingFor: "self" }, "Waiting for the Self stage."],
    ["a submitted review", { state: "submitted", canEdit: false }, "This review is submitted. It cannot be changed."],
    ["a cancelled cycle", { cycleState: "cancelled", canEdit: false }, "The cycle is cancelled. This review cannot be changed."],
    ["a cycle that has not started", { cycleState: "scheduled", canEdit: false }, "The cycle is not active. This review cannot be changed."],
    ["a completed cycle", { cycleState: "completed", canEdit: false }, "The cycle is completed. This review cannot be changed."],
    ["the review of another evaluator", { canEdit: false }, "Only the evaluator can change this review. Answers show after it is submitted."],
  ] as const)("explains %s, and offers no action", async (_label, change, words) => {
    getReview.mockResolvedValue({ kind: "ok", data: review(change) });

    await renderContent();

    expect(screen.getByText(words)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Save draft|Submit review/ })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it.each([
    ["a review of another evaluator", { perspective: "manager" }, "This response is restricted by the review confidentiality settings."],
    ["a peer review", { perspective: "peer", evaluatorName: "Anonymous peer" }, "The answers of this perspective are anonymous. They show only in the results, pooled."],
  ] as const)("says why %s is restricted, and shows no question (D5)", async (_what, change, words) => {
    getReview.mockResolvedValue({ kind: "ok", data: review({ ...change, isRestricted: true, canEdit: false, sections: [], stages: [], template: null }) });

    await renderContent();

    expect(screen.getByText(words)).toBeTruthy();
    expect(screen.queryByText("This review has no questions.")).toBeNull();
    expect(screen.queryByRole("button", { name: /Save as Draft|Submit Review/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Back to Reviews" })).toBeTruthy();
  });

  // The facts card names the cycle alone: the note is where a restricted reader learns that it ended.
  it.each([
    ["a restricted review", { perspective: "manager" }, "This response is restricted by the review confidentiality settings. The cycle is completed."],
    ["a peer review", { perspective: "peer" }, "The answers of this perspective are anonymous. They show only in the results, pooled. The cycle is completed."],
  ] as const)("also says that the cycle ended for %s", async (_what, change, words) => {
    getReview.mockResolvedValue({
      kind: "ok",
      data: review({ ...change, cycleState: "completed", isRestricted: true, canEdit: false, sections: [], stages: [], template: null }),
    });

    await renderContent();

    expect(screen.getByText(words)).toBeTruthy();
  });

  it("names the cycle with no badge of its own: the card has one status, that of the review", async () => {
    getReview.mockResolvedValue({ kind: "ok", data: review({ cycleState: "completed", state: "submitted", canEdit: false }) });

    await renderContent();

    const summary = within(screen.getByRole("region", { name: "Review summary" }));
    expect(summary.getByText("ZZ demo")).toBeTruthy();
    expect(summary.getByText("Submitted")).toBeTruthy();
    expect(summary.queryByText("Completed")).toBeNull();
  });

  it("holds the submission while an earlier stage is open again, and still saves a draft", async () => {
    getReview.mockResolvedValue({ kind: "ok", data: review({ state: "in_progress", canEdit: true, waitingFor: "self" }) });

    await renderContent();

    expect(screen.getByText("Waiting for the Self stage. You can save a draft, and submit after that stage is submitted.")).toBeTruthy();
    const submit = screen.getByRole("button", { name: "Submit Review" });
    // The button stays focusable, so it says that it is disabled with ARIA.
    expect(submit).toHaveAttribute("aria-disabled", "true");
    await userEvent.setup().click(submit);
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Save as Draft" }));
    expect(saveReviewDraft).toHaveBeenCalledWith(ID, { answers: [], writtenFeedback: "" });
  });

  describe("the earlier versions (PRD Rev-006, Rec-003)", () => {
    const entry = (version: number, words: string | null, writtenFeedback: string | null, reopenReason: string | null) => ({
      version,
      submittedAt: "2026-11-26T02:00:00.000Z",
      answers: words === null ? [] : [{ questionId: QUESTION, score: null, writtenAnswer: words, optionId: null, isNotObserved: false }],
      writtenFeedback,
      reopenReason,
    });

    it("lists them after the review, closed, newest first, with the answers, the feedback, and the reason", async () => {
      getReview.mockResolvedValue({
        kind: "ok",
        data: review({ canEdit: false, history: [entry(2, "Second words.", "Old feedback.", "Wrong ratings"), entry(1, null, null, null)] }),
      });

      await renderContent();

      const region = screen.getByRole("region", { name: "Earlier versions" });
      const versions = [...region.querySelectorAll("details")];
      expect(versions.map((version) => version.querySelector("summary")?.textContent)).toEqual([
        "Version 2, submitted Nov 26, 2026",
        "Version 1, submitted Nov 26, 2026",
      ]);
      expect(versions.some((version) => version.open)).toBe(false);
      const second = within(versions[0] as HTMLElement);
      expect(second.getByText("Reopened by HR: Wrong ratings")).toBeTruthy();
      expect(second.getByRole("heading", { name: "Collaboration" })).toBeTruthy();
      expect(second.getByText("Tell us more")).toBeTruthy();
      expect(second.getByText("Second words.")).toBeTruthy();
      expect(second.getByText("Written Feedback: Old feedback.")).toBeTruthy();
      const first = within(versions[1] as HTMLElement);
      expect(first.getByText("No answer")).toBeTruthy();
      expect(first.queryByText(/Reopened by HR|Written Feedback/)).toBeNull();
      const questions = screen.getByRole("button", { name: /Collaboration/ });
      expect(questions.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("shows nothing of them when there are none", async () => {
      await renderContent();

      expect(screen.queryByRole("region", { name: "Earlier versions" })).toBeNull();
    });
  });

  it("says why HR reopened the review", async () => {
    getReview.mockResolvedValue({ kind: "ok", data: review({ state: "in_progress", reopenReason: "Wrong ratings" }) });

    await renderContent();

    expect(screen.getByText("Reopened by HR: Wrong ratings")).toBeTruthy();
  });

  it("says that a reader of a reopened review sees the last submitted version", async () => {
    getReview.mockResolvedValue({
      kind: "ok",
      data: review({
        state: "in_progress",
        canEdit: false,
        reopenReason: "Wrong ratings",
        response: { version: 1, status: "submitted", submittedAt: "2026-11-26T00:00:00.000Z", answers: [], writtenFeedback: null },
      }),
    });

    await renderContent();

    expect(screen.getByText("Only the evaluator can change this review. These are the answers of the last submitted version.")).toBeTruthy();
  });

  it("goes back to the list with its filters, and never to an address that the URL carries", async () => {
    await renderContent({ cycleId: CYCLE_ID, state: "locked", returnTo: "https://example.invalid/" });

    await userEvent.setup().click(screen.getByRole("button", { name: "Back to Reviews" }));

    expect(push).toHaveBeenCalledWith(`/reviews?cycleId=${CYCLE_ID}&state=locked`);
  });

  it("drops the administrator filters from the way back of anyone else", async () => {
    getCurrentUser.mockResolvedValue({ role: "MANAGER" });

    await renderContent({ cycleId: CYCLE_ID, cycleState: "completed", state: "locked", view: "mine" });
    await userEvent.setup().click(screen.getByRole("button", { name: "Back to Reviews" }));

    // My Reviews has no cycle filter, and no page has a cycle state filter.
    expect(push).toHaveBeenCalledWith("/reviews?state=locked&view=mine");
  });

  it("goes back to the progress of its cycle when an administrator came from there", async () => {
    await renderContent({ from: "cycle" });

    await userEvent.setup().click(screen.getByRole("button", { name: "Back to Cycle" }));

    expect(push).toHaveBeenCalledWith(`/review-cycles/${CYCLE_ID}?tab=progress`);
  });

  it("keeps the way back to the list for anyone else, whatever the address says", async () => {
    getCurrentUser.mockResolvedValue({ role: "MANAGER" });

    await renderContent({ from: "cycle" });
    await userEvent.setup().click(screen.getByRole("button", { name: "Back to Reviews" }));

    expect(push).toHaveBeenCalledWith("/reviews");
  });

  it("answers not found for a review that the caller cannot read", async () => {
    getReview.mockResolvedValue({ kind: "not_found" });
    notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });

    await expect(renderContent()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it.each([
    ["signed_out", "Session ended"],
    ["forbidden", "No company on your account"],
    ["unavailable", "Reviews are unavailable"],
  ])("shows the notice of a %s read", async (kind, title) => {
    getReview.mockResolvedValue({ kind });

    await renderContent();

    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Review Details" })).toBeTruthy();
  });
});

describe("ReviewPage", () => {
  it("shows the heading, and says that the review is loading", () => {
    render(<ReviewPage params={new Promise(() => {})} searchParams={new Promise(() => {})} />);

    expect(screen.getByRole("heading", { name: "Review Details" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Loading the review");
  });
});

describe("an anonymous review", () => {
  it("tells a reader who is not the evaluator that the answers show pooled only", async () => {
    getReview.mockResolvedValue({
      kind: "ok",
      data: review({ perspective: "peer", evaluatorName: "Anonymous peer", state: "submitted", canEdit: false }),
    });

    await renderContent();

    expect(screen.getByText("The answers of this perspective are anonymous. They show only in the results, pooled.")).toBeTruthy();
  });
});

describe("Assessment Details", () => {
  const stage = (perspective: "self" | "manager", evaluatorName: string, state: "submitted" | "locked" | "in_progress", isCurrent: boolean) => ({
    perspective,
    evaluatorName,
    deadline: "2026-12-04T15:59:59.000Z",
    state,
    isCurrent,
  });
  const STAGES = [stage("self", "Iging UserDotTech", "submitted", false), stage("manager", "Iging ManagerDotTech", "locked", true)];
  const summary = () => within(screen.getByRole("region", { name: "Review summary" }));
  const show = async (change: Partial<ReviewDetailDto>) => {
    getReview.mockResolvedValue({ kind: "ok", data: review(change) });
    await renderContent();
  };

  it("shows each stage in order with its status and due date, and marks this one", async () => {
    await show({ stages: STAGES });

    const cards = within(screen.getByRole("list", { name: "Assessment stages" })).getAllByRole("listitem");
    expect(screen.getByRole("heading", { name: "Evaluation Overview" })).toBeTruthy();
    // A finished stage shows a check in place of its number: the list still gives the order.
    expect(cards.map((card) => card.textContent)).toEqual([
      "Self-AssessmentSubmittedDue Dec 4, 2026",
      "2Manager AssessmentLockedDue Dec 4, 2026Awaiting previous assessment",
    ]);
    expect(cards[1]).toHaveAttribute("aria-current", "step");
  });

  const stageList = () => screen.getByRole("list", { name: "Assessment stages" });

  // Four cards wrapped before: the last one stood alone on a row of its own.
  it("keeps four stages in one row of equal cards, or in two columns where the card is narrow", async () => {
    const four = [...STAGES, stage("manager", "Third", "locked", false), stage("self", "Fourth", "locked", false)];
    await show({ stages: four });

    expect(stageList()).toHaveClass("grid", "@sm:grid-cols-2", "@2xl:grid-flow-col", "@2xl:grid-cols-none", "@2xl:auto-cols-fr");
    expect(stageList().className).not.toContain("flex-wrap");
    // The arrow hangs in the gap, so no card is wider than the others.
    const arrows = [...stageList().querySelectorAll("li > svg")];
    expect(arrows).toHaveLength(3);
    for (const arrow of arrows) expect(arrow).toHaveClass("absolute", "hidden", "@2xl:block");
    // In a narrow column of the row the mark stands over the words, so a date keeps its line.
    for (const card of stageList().querySelectorAll("li > div")) expect(card).toHaveClass("@2xl:flex-col", "@5xl:flex-row");
  });

  it("puts two or three stages in one row sooner", async () => {
    await show({ stages: STAGES });

    expect(stageList()).toHaveClass("grid", "@xl:grid-flow-col", "@xl:auto-cols-fr");
    expect(stageList().className).not.toContain("flex-wrap");
    expect(stageList().querySelector("li > svg")).toHaveClass("absolute", "@xl:block");
  });

  it("shows a check on the current stage once it is open, with its status in an outline", async () => {
    await show({ stages: [stage("self", "Iging UserDotTech", "in_progress", true), stage("manager", "Iging ManagerDotTech", "locked", false)] });

    const [current] = within(screen.getByRole("list", { name: "Assessment stages" })).getAllByRole("listitem");
    expect(current!.textContent).toBe("Self-AssessmentIn ProgressDue Dec 4, 2026");
    expect(within(current!).getByText("In Progress")).toHaveClass("border-primary", "text-primary");
  });

  it("writes the facts of the employee under a visible label, with the initials", async () => {
    await show({ stages: STAGES });

    expect(summary().getByText("Employee")).not.toHaveClass("sr-only");
    expect(summary().getByText("IU")).toBeTruthy();
    expect(summary().getByText("Software Engineer")).toBeTruthy();
  });

  it("names the reviewer and the review type in the summary only where no stage card does", async () => {
    await show({ stages: STAGES });
    for (const label of ["Reviewer", "Review Type"]) expect(summary().queryByText(label)).toBeNull();
    for (const label of ["Employee", "Department", "Review Cycle", "Due Date", "Status"]) expect(summary().getByText(label)).toBeTruthy();
  });

  it("names them for a review with no stage card", async () => {
    await show({ stages: [] });

    for (const words of ["Reviewer", "Iging ManagerDotTech", "Review Type", "Manager"]) expect(summary().getByText(words)).toBeTruthy();
  });

  it("says why a review cannot change in the progress panel, not in the facts", async () => {
    await show({
      canEdit: false,
      state: "submitted",
      response: { version: 1, status: "submitted", submittedAt: "2026-11-26T00:00:00.000Z", answers: [], writtenFeedback: "Good quarter." },
      sections: [{ sectionId: guid(121), title: "Collaboration", questions: [{ questionId: QUESTION, prompt: "Tell us more", questionType: "paragraph", isRequired: false, allowNotObserved: false, options: [] }] }],
    });

    expect(summary().queryByText("This review is submitted. It cannot be changed.")).toBeNull();
    expect(screen.getByText("This review is submitted. It cannot be changed.")).toBeTruthy();
  });

  // Each fact grows by the same amount around its content: the space beside every divider is equal.
  it("spaces the facts of one row evenly", async () => {
    await show({ stages: STAGES });

    const facts = screen.getByRole("region", { name: "Review summary" }).querySelector("dl");
    // The row cancels the side padding of the card, so the two ends get the same space as a divider.
    expect(facts).toHaveClass("@2xl:flex", "@2xl:-mx-4", "@2xl:*:flex-auto", "@2xl:*:justify-center", "@2xl:*:px-2");
    // A fact never gets narrower than its longest word.
    expect(facts).toHaveClass("@2xl:*:min-w-min");
    expect(facts?.className).not.toContain("grid-cols-[");
  });

  it("titles the progress with the assessment that the caller answers", async () => {
    await show({ perspective: "self" });

    expect(within(screen.getByRole("complementary", { name: "Review Progress" })).getByText("Self-Assessment")).toBeTruthy();
  });

  it("shows the KPI template and what each indicator reached, from the report that the caller may read", async () => {
    getAccomplishment.mockResolvedValue({
      kind: "ok",
      data: accomplishmentDetail({ status: "verified", actuals: [{ indicatorId: SPRINT, actualValue: 92, remarks: null }] }),
    });

    await show({ goals: { accomplishmentId: guid(171), status: "verified" } });

    expect(getAccomplishment).toHaveBeenCalledWith(guid(171));
    expect(screen.getByRole("heading", { name: "Engineer goals" })).toBeTruthy();
    expect(screen.getByText("Deliver the plan.")).toBeTruthy();
    expect(within(screen.getByRole("table", { name: "Goals performance" })).getByText("102.2%")).toBeTruthy();
  });

  describe("the score of an indicator", () => {
    const withReport = () => {
      getAccomplishment.mockResolvedValue({
        kind: "ok",
        data: accomplishmentDetail({ status: "verified", actuals: [{ indicatorId: SPRINT, actualValue: 92, remarks: null }] }),
      });
      return show({ goals: { accomplishmentId: guid(171), status: "verified" } });
    };
    const scores = () =>
      within(screen.getByRole("table", { name: "Goals performance" }))
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell").at(-1)!.textContent!.replace("Score", ""));

    it("comes from the result of the participant, when the caller may read it", async () => {
      getResult.mockResolvedValue({
        kind: "ok",
        data: { goals: { indicators: [{ indicatorId: SPRINT, score: 4.5 }, { indicatorId: DEFECTS, score: null }] } },
      });

      await withReport();

      expect(getResult).toHaveBeenCalledWith(guid(151));
      // The words of the Results page: two decimals.
      expect(scores()).toEqual(["4.50 / 5", "Not rated"]);
      // An indicator with no score is not drawn as one.
      const card = within(screen.getByRole("table", { name: "Goals performance" }));
      expect(card.getByText("Not rated")).not.toHaveClass("bg-(--pms-review-complete-surface)");
    });

    it.each([
      ["not_found", "Pending"],
      ["unavailable", "Unavailable"],
      ["forbidden", "Unavailable"],
    ])("says why there is none when the result read answers %s", async (kind, words) => {
      getResult.mockResolvedValue({ kind });

      await withReport();

      expect(scores()).toEqual([words, words]);
    });

    it("is not asked for without the report", async () => {
      await show({ goals: { accomplishmentId: guid(171), status: "submitted" } });

      expect(getResult).not.toHaveBeenCalled();
    });
  });

  it("keeps the way to the report when its table cannot be read", async () => {
    await show({ goals: { accomplishmentId: guid(171), status: "submitted" } });

    expect(screen.getByText("The goals table could not be loaded. Open Goals to see the report.")).toBeTruthy();
    expect(screen.queryByRole("table", { name: "Goals performance" })).toBeNull();
    expect(screen.getByRole("link", { name: "Open Goals" })).toBeTruthy();
  });

  it("offers the goals of the participant when the API gives them", async () => {
    await show({ goals: { accomplishmentId: guid(171), status: "submitted" } });

    const card = within(screen.getByRole("region", { name: "Goals Performance" }));
    expect(card.getByRole("link", { name: "Open Goals" })).toHaveAttribute("href", `/goals/${guid(171)}`);
    // The design draws no status of the report on the card.
    expect(card.queryByText("Submitted")).toBeNull();
  });

  it("shows no goals card without them", async () => {
    await show({ goals: null });

    expect(screen.queryByRole("link", { name: "Open Goals" })).toBeNull();
    expect(getAccomplishment).not.toHaveBeenCalled();
  });

  it("takes the written feedback, starts from the saved one, and saves it", async () => {
    await show({ response: { version: 1, status: "draft", submittedAt: null, answers: [], writtenFeedback: "Half way." } });
    const user = userEvent.setup();
    const field = screen.getByRole("textbox", { name: "Written Feedback (optional)" }) as HTMLTextAreaElement;
    expect(field.value).toBe("Half way.");
    expect(field.maxLength).toBe(5000);

    await user.type(field, " Done.");
    await user.click(screen.getByRole("button", { name: "Save as Draft" }));

    expect(saveReviewDraft).toHaveBeenCalledWith(ID, { answers: [], writtenFeedback: "Half way. Done." });
  });

  it("shows the feedback of a read only review as words", async () => {
    await show({
      canEdit: false,
      state: "submitted",
      response: { version: 1, status: "submitted", submittedAt: "2026-11-26T00:00:00.000Z", answers: [], writtenFeedback: "Good quarter." },
    });

    expect(screen.getByText("Good quarter.")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
