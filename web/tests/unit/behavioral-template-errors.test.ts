import { describe, expect, it } from "vitest";
import { choiceList, findErrors } from "@/features/review-templates/services/behavioral-template-errors";
import {
  newBehavioralTemplate,
  type BehavioralTemplate,
  type Question,
  type Section,
} from "@/features/review-templates/services/behavioral-template-state";

const question = (id: string, changes: Partial<Question> = {}): Question => ({
  id,
  title: `Question ${id}`,
  type: "rating_scale",
  description: "", choices: [],
  required: true,
  notObserved: false,
  ...changes,
});
const section = (id: string, changes: Partial<Section> = {}): Section => ({
  id,
  name: `Section ${id}`,
  questions: [question(`${id}-q`)],
  ...changes,
});
const template = (changes: Partial<BehavioralTemplate> = {}): BehavioralTemplate => ({
  ...newBehavioralTemplate(),
  name: "Quarterly Review",
  sections: [section("s1")],
  ...changes,
});
const choiceQuestion = (id: string, choices: string[], title = `Question ${id}`) =>
  question(id, { type: "multiple_choice", choices, title });

describe("findErrors", () => {
  it("finds no problem in a complete template", () => {
    expect(findErrors(template())).toEqual([]);
  });

  // The summary lists the problems in this order and focuses the first, so the order is the page order.
  it("lists the problems as the page shows them: the name, then each section and its questions", () => {
    const given = template({
      name: " ",
      sections: [
        section("s1", { name: " ", questions: [question("q1", { title: " " })] }),
        section("s2", { questions: [] }),
      ],
    });

    expect(findErrors(given)).toEqual([
      { fieldId: "template-name", message: "Enter a template name." },
      { fieldId: "section-s1", message: "Enter a section title." },
      { fieldId: "question-q1", message: "Enter a question title." },
      { fieldId: "questions-s2", message: "Add at least one question to this section." },
    ]);
  });

  it("says a template with no section as a problem of the whole form, after the name problem", () => {
    expect(findErrors(template({ name: "", sections: [] }))).toEqual([
      { fieldId: "template-name", message: "Enter a template name." },
      { fieldId: "behavioral-template-form", message: "Add a section and at least one question." },
    ]);
  });

  it("keeps the two problems of one section apart: its title, and its questions", () => {
    const given = template({ sections: [section("s1"), section("s2", { name: "", questions: [] })] });

    expect(findErrors(given)).toEqual([
      { fieldId: "section-s2", message: "Enter a section title." },
      { fieldId: "questions-s2", message: "Add at least one question to this section." },
    ]);
  });

  it("asks to fill in or remove an empty option first, then for two different options", () => {
    const given = template({ sections: [section("s1", { questions: [choiceQuestion("q1", ["", "Yes"])] })] });

    expect(findErrors(given)).toEqual([
      { fieldId: "choice-q1-0", message: "Fill in or remove the empty option." },
      { fieldId: "choice-q1-0", message: "Enter at least two different options." },
    ]);
  });

  it("catches options that differ only by case or by spaces around them", () => {
    const given = template({ sections: [section("s1", { questions: [choiceQuestion("q1", ["Yes", " yes "])] })] });

    expect(findErrors(given)).toEqual([
      { fieldId: "choice-q1-0", message: "Enter at least two different options." },
    ]);
  });

  it("says a missing question title and its options apart", () => {
    const given = template({ sections: [section("s1", { questions: [choiceQuestion("q1", ["A"], " ")] })] });

    expect(findErrors(given)).toEqual([
      { fieldId: "question-q1", message: "Enter a question title." },
      { fieldId: "choice-q1-0", message: "Enter at least two different options." },
    ]);
  });

  it("accepts two different options", () => {
    const given = template({ sections: [section("s1", { questions: [choiceQuestion("q1", ["Yes", "No"])] })] });

    expect(findErrors(given)).toEqual([]);
  });
});

describe("choiceList", () => {
  it("trims the options and drops the empty ones", () => {
    expect(choiceList([" A ", "", "  ", "B"])).toEqual(["A", "B"]);
  });
});
