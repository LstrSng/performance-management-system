import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "../../src");
const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });

describe("the star of a required field", () => {
  it("is written by RequiredMark only, so every one is red", () => {
    // A star typed beside words, or in a span of its own, would not be red.
    const typed = /[A-Za-z] \*<\/|>\s*\*\s*<\/span>/;
    const offenders = files(SRC).filter((file) => !file.endsWith("required-mark.tsx") && typed.test(readFileSync(file, "utf8")));

    expect(offenders.map((file) => file.slice(SRC.length + 1))).toEqual([]);
  });
});
