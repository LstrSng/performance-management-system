import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const surfaces = readFileSync(join(__dirname, "../../src/styles/surfaces.css"), "utf8");
const [light = "", dark = ""] = surfaces.split("\n.dark {");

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

const hex = (block: string, name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6});`).exec(block)?.[1] ?? "";

describe("the scrollbar", () => {
  it("is a thin round thumb with no track, in a 10px lane", () => {
    expect(surfaces).toMatch(/::-webkit-scrollbar\s*\{\s*width: 0\.625rem;\s*height: 0\.625rem;/);
    expect(surfaces).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*border: 0\.125rem solid transparent;[^}]*background: var\(--pms-control-border\) content-box;/);
    expect(surfaces).toMatch(/::-webkit-scrollbar-track,\s*::-webkit-scrollbar-corner\s*\{\s*background: transparent;/);
  });

  // Chrome drops the custom thumb of an element that also has a standard scrollbar property.
  it("keeps the standard properties for a browser without the custom thumb", () => {
    const [custom = "", standard = ""] = surfaces.split("@supports not selector(::-webkit-scrollbar)");

    expect(custom).not.toMatch(/scrollbar-(width|color):/);
    expect(standard).toMatch(/scrollbar-width: thin;/);
    expect(standard).toMatch(/scrollbar-color: var\(--pms-control-border\) transparent;/);
  });

  it("leaves the system scrollbar in high contrast, and stays under the utilities that hide one", () => {
    expect(surfaces).toMatch(/@layer base \{\s*@media \(forced-colors: none\) \{\s*::-webkit-scrollbar/);
  });

  // The panel of the light theme is the white surface of colors.css.
  it.each([
    ["light", light, "#ffffff"],
    ["dark", dark, hex(dark, "--pms-panel")],
  ])("keeps the %s thumb at 3 to 1 or better on the canvas and the panel", (_theme, block, panel) => {
    const thumb = hex(block, "--pms-control-border");

    expect(contrast(thumb, hex(block, "--pms-canvas"))).toBeGreaterThanOrEqual(3);
    expect(contrast(thumb, panel)).toBeGreaterThanOrEqual(3);
  });
});
