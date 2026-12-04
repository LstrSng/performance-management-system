import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toast";
import { ReviewCycleSavedNotice } from "@/features/review-cycles/components/review-cycle-saved-notice";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/review-cycles" }));

const renderNotice = (saved: string | string[] | undefined) =>
  render(
    <Toaster>
      <ReviewCycleSavedNotice saved={saved} />
    </Toaster>,
  );

describe("ReviewCycleSavedNotice", () => {
  it.each([
    ["draft", "Successfully Saved!", "The review cycle has been successfully saved as a draft."],
    ["updated", "Successfully Updated!", "The review cycle has been successfully updated."],
    ["launched", "Successfully Launched!", "The review cycle has been successfully launched."],
    ["scheduled", "Successfully Scheduled!", "The review cycle has been successfully scheduled."],
    ["cancelled", "Successfully Cancelled!", "The review cycle has been successfully cancelled."],
  ])("shows a toast for a %s cycle", async (saved, title, description) => {
    renderNotice(saved);

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(title));
    expect(screen.getByRole("status")).toHaveTextContent(description);
    expect(screen.getByRole("status")).toHaveAttribute("data-slot", "toast");
  });

  it.each([undefined, "", "published", "toString", "constructor", "__proto__", ["draft", "draft"]])("says nothing for the flag %j", async (saved) => {
    renderNotice(saved);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText(/successfully/i)).toBeNull();
  });
});
