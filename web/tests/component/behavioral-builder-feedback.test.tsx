import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BehavioralTemplateCreateForm } from "@/features/review-templates/components/behavioral-template-create-form";
import { createBehavioralTemplate } from "@/features/review-templates/services/save-behavioral-template";

vi.mock("@/features/review-templates/services/save-behavioral-template", () => ({ createBehavioralTemplate: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  vi.mocked(createBehavioralTemplate).mockReset().mockResolvedValue({ message: "" });
});

const name = () => screen.getByLabelText(/template name/i);
const sectionTitles = () => screen.getAllByLabelText(/section title/i);
const questionTitle = () => screen.getByLabelText(/question title/i);
const menu = () => within(screen.getByRole("complementary", { name: "Add to the template" }));
const save = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole("button", { name: "Save as Draft" }));

describe("validation of the builder", () => {
  it("marks each invalid field where it is, with its message, and focuses the first", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);

    await save(user);

    for (const [field, message] of [
      [name(), "Enter a template name."],
      [sectionTitles()[0]!, "Enter a section title."],
      [questionTitle(), "Enter a question title."],
    ] as const) {
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(field).toHaveAccessibleDescription(message);
    }
    expect(name()).toHaveFocus();
    expect(screen.queryByText("Fix the following before continuing")).toBeNull();
    expect(createBehavioralTemplate).not.toHaveBeenCalled();
  });

  it("drops the message of a field once it is fixed, and keeps the others", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await save(user);

    await user.type(name(), "Quarterly");

    expect(screen.queryByText("Enter a template name.")).toBeNull();
    expect(name()).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter a section title.")).toBeTruthy();
  });

  it("marks nothing on a card that was added after the save", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await save(user);

    await user.click(menu().getByRole("button", { name: "Short Answer" }));

    expect(screen.getAllByText("Enter a question title.")).toHaveLength(1);
  });

  it("marks the empty option of a question, and says why under the options", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.click(menu().getByRole("button", { name: "Dropdown" }));
    const dropdown = within(screen.getAllByLabelText(/question title/i)[1]!.closest("[data-active]") as HTMLElement);
    await user.type(dropdown.getByLabelText("Option 1"), "Yes");

    await save(user);

    expect(dropdown.getByLabelText("Option 2")).toHaveAttribute("aria-invalid", "true");
    expect(dropdown.getByLabelText("Option 1")).not.toHaveAttribute("aria-invalid", "true");
    expect(dropdown.getByText(/Fill in or remove the empty option./)).toBeTruthy();
  });
});

describe("required marks of the builder", () => {
  it("shows every star in red, and keeps it from a screen reader", () => {
    render(<BehavioralTemplateCreateForm />);

    const stars = screen.getAllByText("*");
    expect(stars.length).toBeGreaterThanOrEqual(3);
    for (const star of stars) {
      expect(star).toHaveClass("text-destructive");
      expect(star).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("the delete buttons of the builder", () => {
  it("are red on a light red, for a question and for a section; the others are not", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.click(menu().getByRole("button", { name: "Section" }));
    const red = ["bg-(--pms-review-alert-surface)", "text-(color:--pms-review-alert-ink)"];

    expect(screen.getByRole("button", { name: "Delete section 1" })).toHaveClass(...red);
    expect(screen.getAllByRole("button", { name: "Delete question 1" })[0]).toHaveClass(...red);
    expect(screen.getAllByRole("button", { name: "Duplicate question 1" })[0]).not.toHaveClass(red[0]!);
  });
});

describe("the section that takes the next field", () => {
  it("is shown by the outline of the chosen card only: no badge, and no line in the menu", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.click(menu().getByRole("button", { name: "Section" }));
    await user.click(sectionTitles()[0]!);

    expect(screen.queryByText("Adding here")).toBeNull();
    expect(menu().queryByText(/adds to section/i)).toBeNull();
    expect(document.querySelectorAll('[data-active="true"]')).toHaveLength(1);
  });

  it("outlines a chosen card with its own 1px border, and adds no ring around it", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);

    await user.click(sectionTitles()[0]!);
    const header = document.querySelector('[data-active="true"]') as HTMLElement;
    expect(header).toHaveClass("data-[active=true]:border-primary");
    expect(header.className).not.toMatch(/active=true]:ring/);

    await user.click(questionTitle());
    const question = document.querySelector('[data-active="true"]') as HTMLElement;
    // The wrapper colors the border of the card inside it.
    expect(question).toHaveClass("data-[active=true]:*:border-primary");
    expect(question.className).not.toMatch(/active=true]:ring/);
  });

  it("outlines the one card that the next field goes after, also on a click that focuses nothing", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    const active = () => document.querySelectorAll('[data-active="true"]');
    expect(active()).toHaveLength(0);

    await user.click(screen.getByText("Scale Preview"));

    expect(active()).toHaveLength(1);
    expect(active()[0]).toContainElement(questionTitle());
  });
});
