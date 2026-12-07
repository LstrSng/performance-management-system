import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, set } = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get, set }) }));
vi.mock("server-only", () => ({}));

import { PAGE_SIZE_COOKIE } from "@/constants/page-size";
import { getPageSize } from "@/services/page-size-preference";
import { savePageSize } from "@/services/save-page-size";

const ALLOWED = [10, 20, 50] as const;

beforeEach(() => {
  get.mockReset();
  set.mockReset();
});

describe("getPageSize", () => {
  it("reads the rows per page that the person chose", async () => {
    get.mockReturnValue({ value: "20" });

    expect(await getPageSize(ALLOWED, 10)).toBe(20);
    expect(get).toHaveBeenCalledWith(PAGE_SIZE_COOKIE);
  });

  it.each([undefined, { value: "7" }, { value: "abc" }, { value: "20.5" }, { value: "" }, { value: "1000" }])(
    "falls back to the default for %o",
    async (cookie) => {
      get.mockReturnValue(cookie);

      expect(await getPageSize(ALLOWED, 10)).toBe(10);
    },
  );

  it("takes only a size that the list offers", async () => {
    get.mockReturnValue({ value: "50" });

    expect(await getPageSize([10, 20], 10)).toBe(10);
  });
});

describe("savePageSize", () => {
  // Not httpOnly: it is a display preference, and the loading state reads it to draw the right number of rows. The server checks it on every read.
  it("keeps the choice in a cookie, for a year, and out of the address", async () => {
    await savePageSize(50);

    expect(set).toHaveBeenCalledWith(PAGE_SIZE_COOKIE, "50", {
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  });

  it.each([7, 0, -10, 1000, 20.5, Number.NaN, "20", null, undefined])("keeps nothing for %o", async (size) => {
    await savePageSize(size as number);

    expect(set).not.toHaveBeenCalled();
  });
});
