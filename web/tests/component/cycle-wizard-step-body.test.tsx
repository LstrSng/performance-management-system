import type { ReviewCycleOptionsDto } from "@pms/shared-types";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StepBody } from "@/features/review-cycles/components/cycle-wizard-step-body";
import { newCycleDraft } from "@/features/review-cycles/services/cycle-draft";

const IGING = "284ddc9e-ebe4-468d-945f-fb18af72e622";
const MARIA = "7c0a8a52-3f0b-4b52-9d52-5a3b3a7d0b11";
const KPI = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

const person = (employeeId: string, name: string) => ({
  employeeId,
  name,
  position: "Software Engineer",
  department: "Engineering",
  employeeCode: `EMP-${name}`,
  managerId: null,
  managerName: null,
});
const OPTIONS: ReviewCycleOptionsDto = {
  employees: [person(IGING, "Iging DotTech"), person(MARIA, "Maria Santos")],
  kpiTemplates: [{ templateId: KPI, name: "Engineer goals", position: "Software Engineer", version: 1 }],
  behavioralTemplates: [],
  hrEvaluators: [],
};

describe("StepBody, the participants step", () => {
  // A template choice belongs to a participant: when the participant leaves the list, the choice leaves with them.
  it("drops the template choice of a participant who is deselected, and keeps the others", async () => {
    const onEdit = vi.fn();
    const draft = {
      ...newCycleDraft(),
      participantIds: [IGING, MARIA],
      kpiChoices: { [IGING]: KPI, [MARIA]: KPI },
    };
    render(
      <StepBody
        step={2}
        draft={draft}
        options={OPTIONS}
        errors={{}}
        selectedEmployees={OPTIONS.employees}
        onEdit={onEdit}
        onStep={vi.fn()}
      />,
    );

    await userEvent.setup().click(screen.getByRole("checkbox", { name: "Select Iging DotTech" }));

    expect(onEdit).toHaveBeenCalledWith({ participantIds: [MARIA], kpiChoices: { [MARIA]: KPI } });
  });
});
