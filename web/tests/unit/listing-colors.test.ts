import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ACCOMPLISHMENT_STATUS_TONES, GOAL_STATUS_TONES } from "@/constants/domain-labels";

const colors = readFileSync(join(__dirname, "../../src/styles/colors.css"), "utf8");
const [light = "", dark = ""] = colors.split("\n.dark {");

function token(block: string, name: string): string {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1];
  if (!value) throw new Error(`${name} is missing`);
  const raw = value.trim();
  const reference = /^var\((--[a-z-]+)\)$/.exec(raw)?.[1];
  return reference ? token(light, reference) : raw;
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

// The surfaces that the user gave on 2026-12-01.
describe.each([
  ["active", "#ebf6fa"],
  ["neutral", "#f5f5f5"],
  ["complete", "#daffea"],
  ["alert", "#ffe3e0"],
  ["queued", "#fffbeb"],
])("the %s status badge", (tone, surface) => {
  it("has the given surface, with ink at 4.5 to 1 or better in both themes", () => {
    expect(token(light, `--pms-review-${tone}-surface`)).toBe(surface);
    expect(dark).not.toContain(`--pms-review-${tone}-`);
    expect(contrast(token(light, `--pms-review-${tone}-ink`), surface)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the table and tab colors", () => {
  // The canvas of surfaces.css in each theme.
  it.each([
    ["light", light, "#f8fafc"],
    ["dark", dark, "#111827"],
  ])("keeps the %s header and active tab text at 4.5 to 1 or better", (_theme, block, canvas) => {
    expect(contrast(token(block, "--pms-table-header-text"), token(block, "--pms-table-header"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(block, "--pms-tab-active-text"), canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it("tints the light header as in Figma", () => {
    expect(token(light, "--pms-table-header")).toBe("#e6f0fa");
  });

  // The user chose the Figma blue for buttons. White on it measures 2.9 to 1: web/DESIGN.md records it.
  it("fills light buttons with the Figma blue, and leaves the action color for links", () => {
    expect(token(light, "--pms-button")).toBe("#559cda");
    expect(token(light, "--pms-action")).toBe("#205b99");
    expect(/--pms-button:\s*var\(--pms-action\);/.test(dark)).toBe(true);
  });
});

describe("the Pending tone", () => {
  it("covers work that waits for another person", () => {
    expect(GOAL_STATUS_TONES.pending_approval).toBe("queued");
    expect(ACCOMPLISHMENT_STATUS_TONES.submitted).toBe("queued");
    expect(ACCOMPLISHMENT_STATUS_TONES.draft).toBe("neutral");
  });
});
