import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../../src");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");

// toast.tsx is off limits. The employee dialogs keep their own 1px ring (Lester, 2026-11-27).
const KEPT = new Set([
  "components/ui/toast.tsx",
  "features/employees/components/employee-dialog-classes.ts",
]);
const SOURCES = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => /\.tsx?$/.test(path) && !KEPT.has(path));

// A ring drawn on focus stacks on top of the global outline, so focus looks thick.
const FOCUS_RING =
  /(?:focus-visible\]?|focus-within|focused=true\][^:\s"]*):ring-(?:[1-9]|\[)/;

describe("the focus ring", () => {
  it("is one 2px outline in the focus color", () => {
    const surfaces = read("styles/surfaces.css");

    expect(surfaces).toMatch(/outline: 2px solid var\(--pms-focus\);/);
    expect(surfaces).not.toMatch(/outline: 3px solid var\(--pms-focus\)/);
  });

  it("has no second ring drawn on focus anywhere in the app", () => {
    expect(SOURCES.length).toBeGreaterThan(100);
    expect(SOURCES.filter((path) => FOCUS_RING.test(read(path)))).toEqual([]);
  });
});
