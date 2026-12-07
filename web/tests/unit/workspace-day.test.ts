import { describe, expect, it } from "vitest";

import { workspaceDay } from "@/utils/workspace-date";

describe("workspaceDay", () => {
  it("names the calendar day in Manila, which is ahead of UTC", () => {
    expect(workspaceDay(new Date("2026-12-04T16:30:00Z"))).toBe("2026-12-05");
    expect(workspaceDay(new Date("2026-12-05T15:59:59Z"))).toBe("2026-12-05");
  });
});
