import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BehavioralTemplatePreview } from "@/features/review-templates/components/behavioral-template-preview";
import type { BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";

const question = (id: string, title: string) => ({ id, title, type: "rating_scale" as const, description: "", choices: [], required: true, notObserved: true });

const template: BehavioralTemplate = {
  name: "Self Performance Review",
  description: "Two sections.",
  category: "general_performance",
  reviewType: "self",
  sections: [
    { id: "s1", name: "Execution", questions: [question("a", "Meets deadlines?"), question("b", "")] },
    { id: "s2", name: "Collaboration", questions: [{ ...question("c", "Shares knowledge?"), type: "multiple_choice", description: "", choices: ["Daily", " ", "Weekly"] }] },
  ],
};

const show = (onBack = vi.fn()) => render(<BehavioralTemplatePreview template={template} onBack={onBack} />);

describe("BehavioralTemplatePreview", () => {
  it("is headed as the preview, and offers only the way back to the builder", async () => {
    const onBack = vi.fn();
    show(onBack);

    expect(screen.getByRole("heading", { level: 1, name: "Behavioral Assessment Template Preview" })).toBeTruthy();
    expect(screen.getByText("Preview how the questionnaire will appear to respondents.")).toBeTruthy();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Back to Builder"]);

    await userEvent.setup().click(screen.getByRole("button", { name: "Back to Builder" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("keeps the header in place: only the cards under it scroll", () => {
    show();

    const body = screen.getByRole("region", { name: "Template preview" });
    expect(body).toHaveAttribute("data-slot", "pinned-body");
    expect(body.contains(screen.getByRole("heading", { level: 1 }))).toBe(false);
    expect(body.contains(screen.getByRole("heading", { name: "Self Performance Review" }))).toBe(true);
  });

  it("numbers the questions straight through the sections", () => {
    show();

    const second = screen.getByRole("region", { name: "Collaboration" });
    expect(within(second).getByText("Question 3")).toBeTruthy();
  });

  it("names a question with no words yet, leaves out blank options, and has nothing to answer with", () => {
    show();

    expect(screen.getByText("Untitled question")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Options" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("does not show the review type: the design of the name card has none", () => {
    show();

    expect(screen.queryByText(/self review/i)).toBeNull();
  });
});
