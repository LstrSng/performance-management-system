import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The tests run from the web folder.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const surfaces = read("src/styles/surfaces.css");

describe("toast layer", () => {
  it("puts the toast area above modals (z-50) with a token", () => {
    const layer = Number(surfaces.match(/--pms-layer-toast:\s*(\d+)/)?.[1]);
    expect(layer).toBeGreaterThan(50);
    expect(surfaces).toMatch(/\[data-slot="toast-viewport"\]\s*\{[^}]*z-index:\s*var\(--pms-layer-toast\)/);
  });

  it("keeps the rule outside Tailwind layers, so it overrides the z-50 class", () => {
    expect(surfaces).not.toMatch(/@layer[^{]*\{[^]*\[data-slot="toast-viewport"\]/);
  });

  it("leaves the modal at z-50", () => {
    expect(read("src/components/ui/dialog.tsx")).toContain("z-50");
  });
});
