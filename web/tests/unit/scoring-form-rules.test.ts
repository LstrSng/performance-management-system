import type { ReviewQuestionDto, ReviewSectionDto } from "@pms/shared-types";
import { describe, expect, it } from "vitest";
import { differs, missingRequired, requiredOf } from "@/features/evaluations/services/scoring-form-rules";

const question = (questionId: string, isRequired: boolean): ReviewQuestionDto => ({
  questionId,
  prompt: `Prompt ${questionId}`,
  questionType: "rating_scale",
  isRequired,
  allowNotObserved: false,
  options: [],
});
const section = (sectionId: string, questions: ReviewQuestionDto[]): ReviewSectionDto => ({ sectionId, title: sectionId, questions });

const SECTIONS = [section("s1", [question("q1", true), question("q2", false)]), section("s2", [question("q3", true)])];

describe("requiredOf", () => {
  it("lists the required questions of every section, and no optional one", () => {
    expect(requiredOf(SECTIONS).map((item) => item.questionId)).toEqual(["q1", "q3"]);
  });
});

describe("missingRequired", () => {
  it("lists a required question with no value, a blank one, or only spaces, each under its id", () => {
    expect(missingRequired(SECTIONS, {})).toEqual({ q1: "Answer this question.", q3: "Answer this question." });
    expect(missingRequired(SECTIONS, { q1: "", q3: "   " })).toEqual({ q1: "Answer this question.", q3: "Answer this question." });
  });

  it("lists nothing for an answered question, and never an optional question", () => {
    expect(missingRequired(SECTIONS, { q1: "4", q3: "5" })).toEqual({});
    expect(Object.keys(missingRequired(SECTIONS, { q1: "4" }))).toEqual(["q3"]);
  });
});

describe("differs", () => {
  it("is false when every answer is as saved", () => {
    expect(differs(SECTIONS, { q1: "4", q3: "5" }, { q1: "4", q3: "5" })).toBe(false);
  });

  it("does not count spaces around a text as a change, because the API trims them", () => {
    expect(differs(SECTIONS, { q1: " 4 " }, { q1: "4" })).toBe(false);
  });

  it("does not count a missing answer against a blank one as a change", () => {
    expect(differs(SECTIONS, {}, { q1: "" })).toBe(false);
    expect(differs(SECTIONS, { q1: "" }, {})).toBe(false);
  });

  it("is true when an answer changed, or was added or cleared", () => {
    expect(differs(SECTIONS, { q1: "5" }, { q1: "4" })).toBe(true);
    expect(differs(SECTIONS, { q1: "4" }, {})).toBe(true);
    expect(differs(SECTIONS, {}, { q1: "4" })).toBe(true);
  });

  it("ignores a value that no question of the sections owns", () => {
    expect(differs(SECTIONS, { other: "x" }, {})).toBe(false);
  });
});
