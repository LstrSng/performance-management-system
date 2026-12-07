import { describe, expect, it } from "vitest";

import { canDrop, cardName } from "@/features/review-templates/services/behavioral-card-sort";

const section = { sectionId: "s1" };
const question = { sectionId: "s1", questionId: "a" };
const emptySlot = { sectionId: "s2", isSlot: true };

describe("canDrop: a card lands on its own kind only", () => {
  it("lets a section land on a section, and on nothing else", () => {
    expect(canDrop(section, { sectionId: "s2" })).toBe(true);
    expect(canDrop(section, question)).toBe(false);
    expect(canDrop(section, emptySlot)).toBe(false);
  });

  it("lets a question land on a question, or in the slot of a section with none", () => {
    expect(canDrop(question, { sectionId: "s2", questionId: "b" })).toBe(true);
    expect(canDrop(question, emptySlot)).toBe(true);
    expect(canDrop(question, section)).toBe(false);
  });
});

describe("cardName: what a screen reader hears while a card moves", () => {
  const sections = [{ id: "s1", name: "One", questions: [{ id: "a" }, { id: "b" }] }, { id: "s2", name: "Two", questions: [] }];

  it("names a card by its place, never by its id", () => {
    expect(cardName(sections, { sectionId: "s2" })).toBe("section 2");
    expect(cardName(sections, { sectionId: "s1", questionId: "b" })).toBe("question 2 of section 1");
    expect(cardName(sections, emptySlot)).toBe("section 2");
  });

  it("calls a title block by its kind, and gives it no question number", () => {
    const withBlock = [{ id: "s1", questions: [{ id: "t", type: "title_description" }, { id: "a", type: "paragraph" }] }];

    expect(cardName(withBlock, { sectionId: "s1", questionId: "t" })).toBe("title block of section 1");
    expect(cardName(withBlock, { sectionId: "s1", questionId: "a" })).toBe("question 1 of section 1");
  });
});
