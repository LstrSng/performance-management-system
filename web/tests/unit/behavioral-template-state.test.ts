import { describe, expect, it } from "vitest";
import {
  addQuestion,
  addSection,
  moveCard,
  duplicateQuestion,
  moveItem,
  newBehavioralTemplate,
} from "@/features/review-templates/services/behavioral-template-state";

describe("moveItem", () => {
  it("moves an item one step up or down and keeps the other order", () => {
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
  });

  it("leaves the list as it is at either end, and does not change the original", () => {
    const list = ["a", "b", "c"];

    expect(moveItem(list, 0, -1)).toEqual(["a", "b", "c"]);
    expect(moveItem(list, 2, 1)).toEqual(["a", "b", "c"]);
    expect(list).toEqual(["a", "b", "c"]);
  });
});

describe("duplicateQuestion", () => {
  const question = {
    id: "q1",
    title: "Meets deadlines?",
    type: "rating_scale" as const,
    description: "", choices: ["Yes", "No"],
    required: true,
    notObserved: true,
  };

  it("puts a copy with a new id right after the question", () => {
    const result = duplicateQuestion([question, { ...question, id: "q2", title: "Other" }], "q1");

    expect(result.map((item) => item.title)).toEqual(["Meets deadlines?", "Meets deadlines?", "Other"]);
    expect(result[1]!.id).not.toBe("q1");
    expect(result[1]).toMatchObject({ type: "rating_scale", required: true, notObserved: true, description: "", choices: ["Yes", "No"] });
    expect(result[1]!.choices).not.toBe(result[0]!.choices);
  });

  it("leaves the list as it is for an unknown id", () => {
    expect(duplicateQuestion([question], "missing")).toEqual([question]);
  });
});

describe("newBehavioralTemplate", () => {
  it("starts with one section that holds one rating question, and a default category and review type", () => {
    const template = newBehavioralTemplate();

    expect(template).toMatchObject({ name: "", description: "", category: "general_performance", reviewType: "self" });
    expect(template.sections).toHaveLength(1);
    expect(template.sections[0]!.questions).toHaveLength(1);
    expect(template.sections[0]!.questions[0]).toMatchObject({ type: "rating_scale", required: true });
  });

  it("gives the same ids every time: the server and the browser both render it, and random ids make the HTML differ", () => {
    expect(newBehavioralTemplate()).toEqual(newBehavioralTemplate());
  });
});

describe("addQuestion, for the menu of the builder", () => {
  const question = (id: string) => ({ id, title: id, type: "rating_scale" as const, description: "", choices: [], required: true, notObserved: false });
  const sections = [
    { id: "s1", name: "One", questions: [question("a"), question("b")] },
    { id: "s2", name: "Two", questions: [question("c")] },
  ];
  const ids = (list: typeof sections) => list.map((section) => section.questions.map((item) => item.id));

  it("puts a question of the type after the question that had focus", () => {
    const added = addQuestion(sections, { sectionId: "s1", questionId: "a" }, "short_answer");

    expect(added.sections[0]!.questions.map((item) => item.id)).toEqual(["a", added.id, "b"]);
    expect(added.sections[0]!.questions[1]).toMatchObject({ type: "short_answer", title: "" });
    expect(ids(sections)).toEqual([["a", "b"], ["c"]]);
  });

  it("puts it first in the section whose card had focus", () => {
    const added = addQuestion(sections, { sectionId: "s2" }, "paragraph");

    expect(added.sections[1]!.questions.map((item) => item.id)).toEqual([added.id, "c"]);
  });

  it.each([null, { sectionId: "gone" }])("puts it at the end of the last section when the focus is %j", (target) => {
    const added = addQuestion(sections, target, "rating_scale");

    expect(added.sections[1]!.questions.map((item) => item.id)).toEqual(["c", added.id]);
    expect(added.sections[0]!.questions).toHaveLength(2);
  });

  it("gives a multiple choice question two empty options", () => {
    const added = addQuestion(sections, null, "multiple_choice");

    expect(added.sections[1]!.questions[1]!.choices).toEqual(["", ""]);
  });

  it("makes a section for the question when there is none", () => {
    const added = addQuestion([], null, "short_answer");

    expect(added.sections).toHaveLength(1);
    expect(added.sections[0]!.questions.map((item) => item.id)).toEqual([added.id]);
  });
});

describe("addSection, for the menu of the builder", () => {
  const section = (id: string) => ({ id, name: id, questions: [] });
  const sections = [section("s1"), section("s2")];

  it("puts a new section after the one that had focus", () => {
    const added = addSection(sections, { sectionId: "s1", questionId: "a" });

    expect(added.sections.map((item) => item.id)).toEqual(["s1", added.id, "s2"]);
    expect(added.sections[1]!.questions).toHaveLength(1);
  });

  it("puts it at the end when nothing had focus", () => {
    const added = addSection(sections, null);

    expect(added.sections.map((item) => item.id)).toEqual(["s1", "s2", added.id]);
  });
});

describe("moveCard, for a drag in the builder", () => {
  const question = (id: string) => ({ id, title: id, type: "rating_scale" as const, description: "", choices: [], required: true, notObserved: false });
  const sections = [
    { id: "s1", name: "One", questions: [question("a"), question("b"), question("c")] },
    { id: "s2", name: "Two", questions: [question("d")] },
    { id: "s3", name: "Three", questions: [] },
  ];
  const shape = (list: { id: string; questions: { id: string }[] }[]) =>
    list.map((section) => `${section.id}:${section.questions.map((item) => item.id).join("")}`);

  it("moves a question down or up to the place of the question it is dropped on", () => {
    expect(shape(moveCard(sections, { sectionId: "s1", questionId: "a" }, { sectionId: "s1", questionId: "c" }))).toEqual(["s1:bca", "s2:d", "s3:"]);
    expect(shape(moveCard(sections, { sectionId: "s1", questionId: "c" }, { sectionId: "s1", questionId: "a" }))).toEqual(["s1:cab", "s2:d", "s3:"]);
    expect(shape(sections)).toEqual(["s1:abc", "s2:d", "s3:"]);
  });

  it("moves a question to another section: before a question there, or into a section with none", () => {
    expect(shape(moveCard(sections, { sectionId: "s1", questionId: "b" }, { sectionId: "s2", questionId: "d" }))).toEqual(["s1:ac", "s2:bd", "s3:"]);
    expect(shape(moveCard(sections, { sectionId: "s1", questionId: "b" }, { sectionId: "s3" }))).toEqual(["s1:ac", "s2:d", "s3:b"]);
  });

  it("moves a section, with its questions, to the place of the section it is dropped on", () => {
    expect(shape(moveCard(sections, { sectionId: "s3" }, { sectionId: "s1" }))).toEqual(["s3:", "s1:abc", "s2:d"]);
    expect(shape(moveCard(sections, { sectionId: "s1" }, { sectionId: "s2" }))).toEqual(["s2:d", "s1:abc", "s3:"]);
  });

  it.each([
    [{ sectionId: "s1", questionId: "a" }, { sectionId: "s1", questionId: "a" }],
    [{ sectionId: "s1" }, { sectionId: "s1" }],
    [{ sectionId: "s3" }, { sectionId: "s1", questionId: "b" }],
    [{ sectionId: "s1", questionId: "b" }, { sectionId: "s2" }],
    [{ sectionId: "s1", questionId: "gone" }, { sectionId: "s3" }],
    [{ sectionId: "gone" }, { sectionId: "s2" }],
  ])("gives the same list back when nothing moves: %j on %j", (from, to) => {
    expect(moveCard(sections, from, to)).toBe(sections);
  });
});
