import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(__dirname, "../../src/app/layout.tsx"), "utf8");

describe("the root layout", () => {
  // A browser extension (ColorZilla: cz-shortcut-listen) adds attributes to <body> before React
  // loads. The flag covers the attributes of that one element, not of anything inside it.
  it("takes no hydration warning from attributes that an extension adds to the body", () => {
    expect(source).toMatch(/<body [^>]*suppressHydrationWarning/);
  });
});
