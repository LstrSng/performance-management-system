import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const colors = readFileSync(join(__dirname, "../../src/styles/colors.css"), "utf8");
const [light = "", dark = ""] = colors.split("\n.dark {");

/** The brand gradient of the active parent item. The stops do not change. */
const BRAND_GRADIENT = "linear-gradient(90deg, #559cda 0%, #7badff 54.33%, #ffb58d 77.4%, #ed8028 100%)";

function token(block: string, name: string): string {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1];
  if (!value) throw new Error(`${name} is missing`);
  return value.replace(/\s+/g, " ").replace("( ", "(").replace(" )", ")").trim();
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first: string, second: string): number {
  const [high = 0, low = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

describe("the sidebar colors", () => {
  it("keeps the brand gradient with its stops", () => {
    expect(token(light, "--pms-nav-active-gradient")).toBe(BRAND_GRADIENT);
  });

  // Figma and the user set white here (2026-12-01). It measures under 4.5 to 1: web/DESIGN.md records it.
  it("writes white on the gradient in both themes", () => {
    expect(token(light, "--pms-nav-active-text")).toBe("var(--base-on-primary)");
    expect(dark).not.toContain("--pms-nav-active-text");
  });

  // The panels behind the menu: --pms-surface (light) and the dark --pms-panel.
  it.each([
    ["light", light, "#ffffff"],
    ["dark", dark, "#1b2534"],
  ])("keeps the %s menu text at 4.5 to 1 or better on each of its surfaces", (_theme, block, panel) => {
    const text = token(block, "--pms-nav-text");
    const muted = token(block, "--pms-nav-text-muted");

    expect(contrast(text, panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(muted, panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, token(block, "--pms-nav-item-hover"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, token(block, "--pms-nav-item-pressed"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(block, "--pms-nav-current-text"), token(block, "--pms-nav-current"))).toBeGreaterThanOrEqual(4.5);
  });
});
