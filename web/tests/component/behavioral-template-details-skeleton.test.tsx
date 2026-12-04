import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BehavioralTemplateDetailsSkeleton } from "@/features/review-templates/components/behavioral-template-details-skeleton";

describe("BehavioralTemplateDetailsSkeleton", () => {
  it("is a busy status that says what it loads, and holds the shape of the page", () => {
    const { container } = render(<BehavioralTemplateDetailsSkeleton />);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveClass("skeleton-reveal", "px-pms-gutter");
    expect(status).not.toHaveClass("max-w-pms-form");
    // The header stays in place and the cards scroll, as on the page.
    expect(status).toHaveClass("pinned:flex", "pinned:h-full", "pinned:flex-col");
    expect(container.querySelector('[data-slot="card"]')?.parentElement?.parentElement).toHaveClass("pinned:overflow-y-auto");
    // The cards stand in the same column as the page.
    expect(container.querySelector('[data-slot="card"]')?.parentElement).toHaveClass("mx-auto", "max-w-pms-detail");
    expect(screen.getByText("Loading the template")).toBeTruthy();
    // The header, the card of the name, and two section cards.
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(3);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
