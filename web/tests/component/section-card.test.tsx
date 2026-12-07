import { render, screen, within } from "@testing-library/react";
import { TargetIcon } from "lucide-react";
import { describe, expect, it } from "vitest";

import { SectionCard } from "@/components/molecules/section-card";

const card = () => screen.getByRole("region", { name: "Goals Performance" });

describe("SectionCard", () => {
  it("is a region named by its heading, written in the card title size", () => {
    render(
      <SectionCard title="Goals Performance" icon={TargetIcon}>
        <p>rows</p>
      </SectionCard>,
    );

    expect(within(card()).getByRole("heading", { level: 2, name: "Goals Performance" })).toHaveClass("text-pms-card-title");
    expect(card()).toHaveTextContent("rows");
    expect(card().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("rules off its header, with the same side padding as its body", () => {
    render(
      <SectionCard title="Goals Performance" icon={TargetIcon}>
        <p>rows</p>
      </SectionCard>,
    );
    const header = screen.getByRole("heading", { level: 2 }).closest('[data-slot="section-card-header"]');
    const body = screen.getByText("rows").parentElement;

    expect(header).toHaveClass("border-b", "px-4", "sm:px-6");
    expect(body).toHaveClass("p-4", "sm:p-6");
  });

  it("holds a line under the title, an action, and no rule where the design has none", () => {
    render(
      <SectionCard title="Goals Performance" icon={TargetIcon} description="Track it." action={<button type="button">Open Goals</button>} hasDivider={false}>
        <p>rows</p>
      </SectionCard>,
    );

    expect(within(card()).getByText("Track it.")).toBeTruthy();
    expect(within(card()).getByRole("button", { name: "Open Goals" })).toBeTruthy();
    expect(card().querySelector('[data-slot="section-card-header"]')).not.toHaveClass("border-b");
    expect(screen.getByText("rows").parentElement).toHaveClass("pt-0");
  });
});
