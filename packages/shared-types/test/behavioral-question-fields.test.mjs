import assert from "node:assert/strict";
import { test } from "node:test";

import * as shared from "../dist/index.js";

const guid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const DETAILS = { name: "Quarterly Review", category: "general_performance", reviewType: "self" };
const save = (...questions) => shared.saveBehavioralTemplateRequestSchema.safeParse({ ...DETAILS, sections: [{ title: "S", questions }] });
const first = (question) => save(question).data.sections[0].questions[0];
const choice = (questionType, labels) => ({ prompt: "Pick", questionType, isRequired: true, choiceOptions: labels.map((label) => ({ label })) });

test("there are seven question types", () => {
  assert.deepEqual([...shared.BEHAVIORAL_QUESTION_TYPES], [
    "rating_scale",
    "short_answer",
    "paragraph",
    "multiple_choice",
    "multi_select",
    "dropdown",
    "title_description",
  ]);
});

test("a question sends its description trimmed, and none when it is blank", () => {
  const base = { prompt: "Say", questionType: "paragraph", isRequired: true };
  assert.equal(first({ ...base, description: "  Be brief. " }).description, "Be brief.");
  assert.equal("description" in first({ ...base, description: "   " }), false);
  assert.equal("description" in first(base), false);
  assert.equal(save({ ...base, description: "x".repeat(2001) }).success, false);
});

test("multi select and dropdown need two different options, like multiple choice", () => {
  for (const type of ["multi_select", "dropdown"]) {
    assert.deepEqual(first(choice(type, ["Yes", "No"])).choiceOptions, [{ label: "Yes" }, { label: "No" }], type);
    assert.equal(save(choice(type, ["Yes"])).success, false, type);
    assert.equal(save(choice(type, ["Yes", "yes"])).success, false, type);
  }
});

test("a title block is never required and holds no option", () => {
  const block = first({ prompt: "About this part", questionType: "title_description", isRequired: true, allowNotObserved: true, choiceOptions: [{ label: "x" }] });
  assert.equal(block.isRequired, false);
  assert.equal(block.allowNotObserved, null);
  assert.equal("choiceOptions" in block, false);
});

test("an answer of a multi select holds several options, each once, and nothing else", () => {
  const one = (answer) => shared.reviewAnswerSchema.safeParse({ questionId: guid(131), ...answer });
  assert.deepEqual(one({ optionIds: [guid(901), guid(902)] }).data.optionIds, [guid(901), guid(902)]);
  assert.equal("optionIds" in one({ score: 3 }).data, false);
  assert.equal(one({ optionIds: [guid(901), guid(901)] }).success, false);
  assert.equal(one({ optionIds: [guid(901)], score: 3 }).success, false);
  assert.equal(one({ optionIds: [guid(901)], optionId: guid(902) }).success, false);
  assert.equal(one({ optionIds: [guid(901)], isNotObserved: true }).success, false);
  assert.equal(one({ optionIds: ["first"] }).success, false);
  assert.equal(one({ optionIds: Array.from({ length: 101 }, (_, n) => guid(n)) }).success, false);
});
