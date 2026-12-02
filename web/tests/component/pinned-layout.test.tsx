import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReviewCycleListRowDto } from "@pms/shared-types";

import { ListingPagination } from "@/components/molecules/listing-pagination";
import { PinnedBody } from "@/components/molecules/pinned-body";
import { ListingPageTemplate } from "@/components/templates/listing-page-template";
import { ReviewCyclesContent } from "@/features/review-cycles/components/review-cycles-content";
import { ReviewList } from "@/features/review-cycles/components/review-list";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const CYCLE: ReviewCycleListRowDto = {
  cycleId: "00000000-0000-0000-0000-000000000141",
  name: "CY2026-Q4",
  reviewType: "standard",
  state: "active",
  evaluationStart: "2026-11-04",
  evaluationEnd: "2026-12-31",
  deadline: "2026-12-15T00:00:00.000Z",
  participantCount: 3,
  assignmentCount: 9,
  submittedCount: 2,
  completedCount: 1,
  releasedAt: null,
};

const region = (name: string) => screen.getByRole("region", { name });

function reviewList(view?: "mine") {
  return (
    <ReviewList
      page={{ items: [], page: 1, pageSize: 10, totalItems: 0, cycles: [], departments: [] }}
      params={{ page: 1, pageSize: 10, view }}
      isAdmin={false}
      isManager={false}
    />
  );
}

describe("PinnedBody", () => {
  it("is a named region that the keyboard reaches", () => {
    render(<PinnedBody label="Things">rows</PinnedBody>);

    expect(region("Things")).toHaveAttribute("tabindex", "0");
    expect(region("Things")).toHaveAttribute("data-slot", "pinned-body");
    expect(region("Things")).toHaveClass("pinned:overflow-y-auto", "pinned:flex-1", "pinned:min-h-0");
    // It holds its hidden labels: left to the page, they stretch it and make a second scrollbar.
    expect(region("Things")).toHaveClass("relative");
  });

  it("goes back to its top when its key changes, and stays put otherwise", () => {
    const { rerender } = render(<PinnedBody label="Things" resetKey="a">rows</PinnedBody>);
    region("Things").scrollTop = 120;

    rerender(<PinnedBody label="Things" resetKey="a">other rows</PinnedBody>);
    expect(region("Things").scrollTop).toBe(120);

    rerender(<PinnedBody label="Things" resetKey="b">other rows</PinnedBody>);
    expect(region("Things").scrollTop).toBe(0);
  });
});

describe("a page change in a pinned body", () => {
  const pager = (page: number) => (
    <PinnedBody label="Things">
      <ListingPagination page={page} pageSize={10} pageSizes={[10]} totalRows={40} onPageChange={() => {}} onPageSizeChange={() => {}} />
    </PinnedBody>
  );

  it("shows the new page from its top, and leaves the focus where it is", async () => {
    const { rerender } = render(pager(1));
    const next = screen.getByRole("button", { name: "Next page" });
    await userEvent.setup().click(next);
    region("Things").scrollTop = 300;

    rerender(pager(2));

    expect(region("Things").scrollTop).toBe(0);
    expect(next).toHaveFocus();
  });
});

describe("a listing page", () => {
  it("keeps the header out of the part that scrolls", () => {
    render(
      <ListingPageTemplate title="Results">
        <p>rows</p>
      </ListingPageTemplate>,
    );

    expect(region("Results content")).toHaveTextContent("rows");
    expect(within(region("Results content")).queryByRole("heading", { name: "Results" })).toBeNull();
    expect(region("Results content").parentElement).toHaveClass("pinned:h-full", "pinned:flex-col");
  });

  it("leaves the scrolling part to a list that has tabs", () => {
    render(
      <ListingPageTemplate title="Reviews" hasTabs>
        <p>rows</p>
      </ListingPageTemplate>,
    );

    expect(screen.queryByRole("region", { name: "Reviews content" })).toBeNull();
    expect(screen.getByText("rows").parentElement).toHaveClass("pinned:flex", "pinned:flex-1", "pinned:flex-col");
  });

  it("keeps the tabs of the reviews out of the part that scrolls", () => {
    const { rerender } = render(reviewList());
    const body = region("Review list");

    expect(within(body).queryByRole("tablist")).toBeNull();
    expect(within(body).getByRole("searchbox")).toBeTruthy();
    expect(within(body).getByRole("table")).toBeTruthy();

    body.scrollTop = 200;
    rerender(reviewList("mine"));
    expect(region("Review list").scrollTop).toBe(0);
  });

  it("keeps the tabs of the cycles out of the part that scrolls, and scrolls what leads the table", async () => {
    render(<ReviewCyclesContent result={{ kind: "ok", data: [CYCLE] }} lead={<p>Needs attention</p>} />);
    const body = region("Review cycle register list");

    expect(within(body).queryByRole("tablist")).toBeNull();
    expect(within(body).getByText("Needs attention")).toBeTruthy();
    expect(within(body).getByRole("table")).toBeTruthy();

    body.scrollTop = 200;
    await userEvent.setup().click(screen.getByRole("tab", { name: "Active" }));
    expect(region("Review cycle register list").scrollTop).toBe(0);
  });

  it.each([
    ["an empty register", { kind: "ok" as const, data: [] }],
    ["a register that cannot be read", { kind: "unavailable" as const }],
  ])("still shows what leads %s", (_what, result) => {
    render(<ReviewCyclesContent result={result} lead={<p>Needs attention</p>} />);

    expect(screen.getByText("Needs attention")).toBeTruthy();
  });
});
