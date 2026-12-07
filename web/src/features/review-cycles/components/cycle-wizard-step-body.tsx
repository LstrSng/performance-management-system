import type { ReviewCycleOptionsDto, ReviewCycleReadinessDto } from "@pms/shared-types";

import { CycleDetailsForm } from "@/features/review-cycles/components/cycle-details-form";
import { CycleReviewSummary } from "@/features/review-cycles/components/cycle-review-summary";
import { CycleStagesStep } from "@/features/review-cycles/components/cycle-stages-step";
import { CycleTemplatesStep } from "@/features/review-cycles/components/cycle-templates-step";
import { ParticipantSelection } from "@/features/review-cycles/components/participant-selection";
import type { CycleDraft } from "@/features/review-cycles/services/cycle-draft";

interface StepBodyProps {
  step: number;
  draft: CycleDraft;
  options: ReviewCycleOptionsDto;
  errors: Record<string, string>;
  selectedEmployees: ReviewCycleOptionsDto["employees"];
  issues?: ReviewCycleReadinessDto;
  onEdit: (change: Partial<CycleDraft>) => void;
  onStep: (step: number) => void;
}

/** The body of the current step. */
export function StepBody({ step, draft, options, errors, selectedEmployees, issues, onEdit, onStep }: StepBodyProps) {
  switch (step) {
    case 1:
      return <CycleDetailsForm values={draft} onChange={onEdit} errors={errors} />;
    case 2:
      return (
        <ParticipantSelection
          employees={options.employees}
          selectedIds={draft.participantIds}
          onSelectionChange={(participantIds) =>
            onEdit({
              participantIds,
              kpiChoices: Object.fromEntries(
                Object.entries(draft.kpiChoices).filter(([employeeId]) => participantIds.includes(employeeId)),
              ),
            })
          }
        />
      );
    case 3:
      return (
        <CycleTemplatesStep
          participants={selectedEmployees}
          kpiTemplates={options.kpiTemplates}
          behavioralTemplates={options.behavioralTemplates}
          choices={draft}
          onChange={onEdit}
          usesGoals={draft.usesGoals}
          usesBehavioral={draft.usesBehavioral}
        />
      );
    case 4:
      return (
        <CycleStagesStep
          stages={draft.stages}
          hrEvaluators={options.hrEvaluators}
          participantIds={draft.participantIds}
          onChange={(stages) => onEdit({ stages })}
          peers={{
            employees: options.employees,
            choices: draft.peerChoices,
            minimum: draft.anonymityMinimum,
            onChange: (peerChoices) => onEdit({ peerChoices }),
            onMinimumChange: (anonymityMinimum) => onEdit({ anonymityMinimum }),
          }}
          errors={errors}
        />
      );
    default:
      return <CycleReviewSummary draft={draft} issues={issues} onFix={onStep} />;
  }
}
