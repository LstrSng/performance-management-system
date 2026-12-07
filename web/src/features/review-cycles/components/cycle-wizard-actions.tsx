import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { REVIEW_STEP } from "@/features/review-cycles/services/cycle-draft";

interface WizardActionsProps {
  step: number;
  isPending: boolean;
  onStep: (step: number) => void;
  onSave: () => void;
  /** Launch Cycle and Cancel Cycle: only the review step of a saved draft has them. */
  manage?: ReactNode;
}

/** Back and Continue move between the steps. Save as Draft is on every step. */
export function WizardActions({ step, isPending, onStep, onSave, manage }: WizardActionsProps) {
  const isLast = step === REVIEW_STEP;
  return (
    <div className="flex flex-wrap gap-2">
      {step > 1 && (
        <Button type="button" variant="outline" className="min-h-pms-touch rounded-pms-control" onClick={() => onStep(step - 1)}>
          Back
        </Button>
      )}
      {!isLast && (
        <Button type="button" className="min-h-pms-touch rounded-pms-control" onClick={() => onStep(step + 1)}>
          Continue
        </Button>
      )}
      <Button
        type="button"
        variant={isLast ? "default" : "outline"}
        className="min-h-pms-touch rounded-pms-control"
        disabled={isPending}
        onClick={onSave}
      >
        {isPending ? "Saving…" : "Save as Draft"}
      </Button>
      {isLast && manage}
    </div>
  );
}
