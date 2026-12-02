import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GoalTemplateListing } from "@/features/review-templates/components/goal-template-listing";
import {
  DEFAULT_GOAL_TEMPLATE_PARAMS,
  type GoalTemplateListParams,
} from "@/features/review-templates/services/goal-template-selection";

const { replace, savePageSize } = vi.hoisted(() => ({ replace: vi.fn(), savePageSize: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/services/save-page-size", () => ({ savePageSize }));

const PATH = "/reviews/templates/kpi-goal-template";
const ROW = {
  templateId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  position: "Software Engineer",
  company: "Mayon Consolidated Inc.",
  name: "Software Engineer Performance Goals",
  description: null,
  status: "published" as const,
  currentVersion: 1,
  publishedBy: null,
  publishedAt: null,
  archivedAt: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-05T00:00:00.000Z",
  indicatorCount: 3,
};

function renderListing(params: Partial<GoalTemplateListParams> = {}, total = 30) {
  const merged = { ...DEFAULT_GOAL_TEMPLATE_PARAMS, ...params };
  render(
    <GoalTemplateListing rows={[ROW]} total={total} page={merged.page} params={merged} />,
  );
}

beforeEach(() => {
  replace.mockReset();
  savePageSize.mockReset();
});

describe("GoalTemplateListing", () => {
  // The rows per page is a cookie of the person: the address holds the page and the filters only.
  it("keeps the rows per page in the cookie, and out of the address", async () => {
    renderListing({ page: 2 });
    const user = userEvent.setup();

    await user.click(screen.getByRole("combobox", { name: /rows per page/i }));
    await user.click(await screen.findByRole("option", { name: "50" }));

    expect(savePageSize).toHaveBeenCalledWith(50);
    expect(replace).toHaveBeenLastCalledWith(PATH, { scroll: false });
  });

  it("shows the template, the indicator count, and the status as words", () => {
    renderListing();

    expect(screen.getByRole("link", { name: "Software Engineer Performance Goals" }).getAttribute("href")).toBe(`${PATH}/${ROW.templateId}`);
    expect(within(screen.getByRole("table")).getByText("3")).toBeTruthy();
    expect(within(screen.getByRole("table")).getByText("Published")).toBeTruthy();
  });

  it("names the row by the template name, with the position in its own column", () => {
    renderListing();

    const row = within(screen.getByRole("row", { name: /Software Engineer Performance Goals/ }));
    expect(row.getByRole("link", { name: /Software Engineer Performance Goals/ })).toBeTruthy();
    expect(row.getByText("Software Engineer")).toBeTruthy();
  });

  it("lets a long column heading wrap, so it never covers the next one", () => {
    renderListing();

    // The shared table header does not wrap by itself.
    expect(screen.getByRole("table").closest("[class*='min-w-2xl']")?.className).toContain("[&_th]:whitespace-normal");
  });

  it("falls back to the position title for an older template with no name", () => {
    render(
      <GoalTemplateListing
        rows={[{ ...ROW, name: null }]}
        total={1}
        page={1}
        params={DEFAULT_GOAL_TEMPLATE_PARAMS}
      />,
    );

    expect(screen.getByRole("link", { name: /Software Engineer/ })).toBeTruthy();
  });

  it("puts the page in the URL and keeps the other filters", async () => {
    renderListing({ status: "published", q: "eng" });

    await userEvent.setup().click(screen.getByRole("button", { name: /next/i }));

    expect(replace).toHaveBeenLastCalledWith(`${PATH}?status=published&q=eng&page=2`, {
      scroll: false,
    });
  });

  it("waits for a pause in typing before it searches, and goes back to page 1", async () => {
    renderListing({ page: 2 });

    await userEvent.setup().type(screen.getByRole("searchbox"), "eng");

    expect(replace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(`${PATH}?q=eng`, { scroll: false }),
    );
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("clears the search and the status together", async () => {
    renderListing({ status: "archived", q: "eng" });

    await userEvent.setup().click(screen.getByRole("button", { name: "Clear Filters" }));

    await waitFor(() => expect(replace).toHaveBeenLastCalledWith(PATH, { scroll: false }));
  });

  it("says no records match when a filter leaves nothing", () => {
    render(
      <GoalTemplateListing
        rows={[]}
        total={0}
        page={1}
        params={{ ...DEFAULT_GOAL_TEMPLATE_PARAMS, q: "zzz" }}
      />,
    );

    expect(screen.getByText("No records match these filters.")).toBeTruthy();
  });

  it("puts a chosen status in the URL and goes back to page 1", async () => {
    renderListing({ page: 2 });
    const user = userEvent.setup();

    await user.click(screen.getByRole("combobox", { name: /status/i }));
    await user.click(await screen.findByRole("option", { name: "Draft" }));

    expect(replace).toHaveBeenLastCalledWith(`${PATH}?status=draft`, { scroll: false });
  });

  it("offers every status in the filter, Archived included", async () => {
    renderListing();

    await userEvent.setup().click(screen.getByRole("combobox", { name: /status/i }));

    const options = await screen.findAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      "All Statuses",
      "Draft",
      "Published",
      "Archived",
    ]);
  });

});
