import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** Every file with a link back to the page before it. */
const FILES = [
  "components/templates/detail-page-template.tsx",
  "features/review-cycles/components/cycle-wizard.tsx",
  "features/review-templates/components/behavioral-template-details-view.tsx",
  "features/review-templates/components/behavioral-template-editor.tsx",
  "features/review-templates/components/behavioral-template-preview.tsx",
  "features/review-templates/components/kpi-goal-template-editor.tsx",
];

describe("back links", () => {
  it.each(FILES)("shows no underline on hover: %s", (file) => {
    const source = readFileSync(resolve(__dirname, "../../src", file), "utf8");
    expect(source).not.toContain("hover:underline");
  });
});
