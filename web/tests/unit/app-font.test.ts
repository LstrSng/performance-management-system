import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(__dirname, "../../src", path), "utf8");

describe("the font of the app", () => {
  it("loads Poppins with every weight the screens use", () => {
    const layout = read("app/layout.tsx");

    expect(layout).toContain('variable: "--font-poppins"');
    expect(layout).toContain('weight: ["400", "500", "600", "700"]');
    expect(layout).toContain("poppins.variable");
    expect(layout).not.toMatch(/\bInter\b|--font-inter/);
  });

  it("uses it for body text and headings", () => {
    const typography = read("styles/typography.css");

    expect(typography).toContain("--font-sans: var(--font-poppins);");
    expect(typography).toContain("--font-heading: var(--font-poppins);");
  });
});
