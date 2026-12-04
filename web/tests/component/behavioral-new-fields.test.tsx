import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewQuestionDto, ReviewSectionDto } from "@pms/shared-types";

import { ReviewSections } from "@/features/evaluations/components/review-sections";
import { fromReviewAnswers, toSubmitBehavioralAssessmentRequest } from "@/features/evaluations/services/assessment-request";
import { BehavioralTemplateCreateForm } from "@/features/review-templates/components/behavioral-template-create-form";
import { createBehavioralTemplate } from "@/features/review-templates/services/save-behavioral-template";

vi.mock("@/features/review-templates/services/save-behavioral-template", () => ({ createBehavioralTemplate: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  vi.mocked(createBehavioralTemplate).mockReset().mockResolvedValue({ message: "" });
});

const menu = () => within(screen.getByRole("complementary", { name: "Add to the template" }));

describe("the builder, with descriptions and the new types", () => {
  it("offers Title & Desc, Multi Select, and Dropdown in the menu", () => {
    render(<BehavioralTemplateCreateForm />);

    const names = (group: string) =>
      within(menu().getByRole("group", { name: group }))
        .getAllByRole("button")
        .map((button) => button.textContent);
    expect(names("Layout & Structure")).toEqual(["Section", "Title & Desc"]);
    expect(names("Assessment Fields")).toEqual(["Short Answer", "Paragraph", "Rating", "Multiple Choice", "Multi Select", "Dropdown"]);
  });

  it("gives a title block no type, no Required, and no question number", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);

    await user.click(menu().getByRole("button", { name: "Title & Desc" }));

    expect(screen.getByLabelText("Title *")).toHaveFocus();
    expect(screen.getAllByRole("checkbox", { name: "Required" })).toHaveLength(1);
    expect(screen.getAllByRole("combobox", { name: /question type/i })).toHaveLength(1);
    await user.click(screen.getByLabelText(/section title/i));
    await user.click(menu().getByRole("button", { name: "Title & Desc" }));
    // The block stands first, and the one question after both blocks is still Question 1.
    expect(screen.getByText("Question 1")).toBeTruthy();
    expect(screen.queryByText("Question 2")).toBeNull();
  });

  it("sends the descriptions, the options of the new types, and a title block", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.type(screen.getByLabelText(/template name/i), "T");
    await user.type(screen.getByLabelText(/section title/i), "S");
    await user.type(screen.getByLabelText(/question title/i), "Rate");
    await user.type(screen.getByLabelText("Question description"), "How often.");
    await user.click(menu().getByRole("button", { name: "Multi Select" }));
    await user.type(screen.getAllByLabelText(/question title/i)[1]!, "Many");
    await user.type(screen.getByLabelText("Option 1"), "A");
    await user.type(screen.getByLabelText("Option 2"), "B");
    await user.click(menu().getByRole("button", { name: "Title & Desc" }));
    await user.type(screen.getByLabelText("Title *"), "Read first");

    await user.click(screen.getByRole("button", { name: "Save as Draft" }));

    const body = vi.mocked(createBehavioralTemplate).mock.calls[0]![0] as { sections: { questions: object[] }[] };
    expect(body.sections[0]!.questions).toEqual([
      { prompt: "Rate", description: "How often.", questionType: "rating_scale", isRequired: true, allowNotObserved: false },
      { prompt: "Many", questionType: "multi_select", isRequired: true, allowNotObserved: null, choiceOptions: [{ label: "A" }, { label: "B" }] },
      { prompt: "Read first", questionType: "title_description", isRequired: false, allowNotObserved: null },
    ]);
  });

  it("asks for a real question in a section that holds only a title block", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.type(screen.getByLabelText(/template name/i), "T");
    await user.type(screen.getByLabelText(/section title/i), "S");
    await user.click(screen.getByRole("button", { name: "Delete question 1" }));
    await user.click(menu().getByRole("button", { name: "Title & Desc" }));
    await user.type(screen.getByLabelText("Title *"), "Only words");

    await user.click(screen.getByRole("button", { name: "Save as Draft" }));

    expect((await screen.findAllByText("Add at least one question to this section.")).length).toBeGreaterThan(0);
    expect(createBehavioralTemplate).not.toHaveBeenCalled();
  });

  it("shows the description, the options, and the title block in the preview", async () => {
    const user = userEvent.setup();
    render(<BehavioralTemplateCreateForm />);
    await user.type(screen.getByLabelText("Question description"), "How often.");
    await user.click(menu().getByRole("button", { name: "Multi Select" }));
    await user.type(screen.getByLabelText("Option 1"), "A");
    await user.click(menu().getByRole("button", { name: "Title & Desc" }));
    await user.type(screen.getByLabelText("Title *"), "Read first");
    await user.type(screen.getByLabelText("Block description"), "Take your time.");

    await user.click(screen.getByRole("button", { name: "Preview" }));

    expect(screen.getByText("How often.")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Options, choose any" })).getByText("A")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Read first" })).toBeTruthy();
    expect(screen.getByText("Take your time.")).toBeTruthy();
    expect(screen.getByText("2 questions")).toBeTruthy();
    expect(screen.queryByText("Question 3")).toBeNull();
  });
});

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const OPTIONS = [
  { optionId: id(901), label: "Often" },
  { optionId: id(902), label: "Rarely" },
];
const question = (n: number, prompt: string, questionType: ReviewQuestionDto["questionType"], extra: Partial<ReviewQuestionDto> = {}): ReviewQuestionDto => ({
  questionId: id(n),
  prompt,
  questionType,
  isRequired: false,
  allowNotObserved: false,
  options: OPTIONS,
  ...extra,
});
const SECTIONS: ReviewSectionDto[] = [
  {
    sectionId: id(1),
    title: "S",
    questions: [
      question(10, "Read first", "title_description", { description: "Take your time.", options: [] }),
      question(11, "Pick one", "multiple_choice", { description: "Only one." }),
      question(12, "Pick many", "multi_select"),
      question(13, "Pick from a list", "dropdown"),
    ],
  },
];

function renderReview(values: Record<string, string> = {}, onChange = vi.fn()) {
  render(<ReviewSections sections={SECTIONS} openSectionId={id(1)} onOpenChange={vi.fn()} values={values} errors={{}} onChange={onChange} />);
  return onChange;
}

describe("answering the new types", () => {
  it("shows a title block as words, with no number and no control, and counts three questions", () => {
    renderReview();

    expect(screen.getByRole("heading", { name: "Read first" })).toBeTruthy();
    expect(screen.getByText("Take your time.")).toBeTruthy();
    expect(screen.getByText("3 questions")).toBeTruthy();
    expect(screen.queryByText("Question 4")).toBeNull();
  });

  it("offers radios for a multiple choice, and a select for a dropdown", () => {
    renderReview();

    expect(screen.getByRole("radiogroup", { name: /pick one/i })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: /pick from a list/i })).toBeTruthy();
    expect(screen.getByText("Only one.")).toBeTruthy();
  });

  it("offers a checkbox for each option of a multi select, and keeps the chosen ones in order", async () => {
    const onChange = renderReview({ [id(12)]: id(902) });
    const group = screen.getByRole("group", { name: /pick many/i });
    expect(within(group).getByRole("checkbox", { name: "Rarely" })).toBeChecked();

    await userEvent.setup().click(within(group).getByRole("checkbox", { name: "Often" }));

    expect(onChange).toHaveBeenCalledWith(id(12), `${id(901)},${id(902)}`);
  });

  it("reads the description of a radio or checkbox question to a screen reader", () => {
    render(
      <ReviewSections
        sections={[{ sectionId: id(1), title: "S", questions: [question(11, "Pick one", "multiple_choice", { description: "Only one." }), question(12, "Pick many", "multi_select", { description: "Any of them." })] }]}
        openSectionId={id(1)}
        onOpenChange={vi.fn()}
        values={{}}
        errors={{}}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("radiogroup", { name: /pick one/i })).toHaveAccessibleDescription(/Only one./);
    expect(screen.getByRole("group", { name: /pick many/i })).toHaveAccessibleDescription(/Any of them./);
  });

  it("sends the options of a multi select as a list, and reads them back", () => {
    const body = toSubmitBehavioralAssessmentRequest(SECTIONS, { [id(12)]: `${id(901)},${id(902)}`, [id(13)]: id(901) });

    expect(body.data?.answers).toEqual([
      { questionId: id(12), score: null, writtenAnswer: null, optionId: null, optionIds: [id(901), id(902)], isNotObserved: false },
      { questionId: id(13), score: null, writtenAnswer: null, optionId: id(901), isNotObserved: false },
    ]);
    expect(fromReviewAnswers(body.data!.answers)).toEqual({ [id(12)]: `${id(901)},${id(902)}`, [id(13)]: id(901) });
  });

  it("lists the chosen options of a saved multi select in words", () => {
    render(<ReviewSections sections={SECTIONS} openSectionId={id(1)} onOpenChange={vi.fn()} values={{ [id(12)]: `${id(901)},${id(902)}` }} errors={{}} />);

    expect(screen.getByText("Often, Rarely")).toBeTruthy();
  });
});
