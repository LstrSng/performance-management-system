import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { REVIEW_STEP } from "@/features/review-cycles/services/cycle-draft";

/** Saved participants that the options no longer list: the save removes them, so HR is told first. */
function removedNote(count: number): string {
  return count === 1
    ? "1 saved participant is no longer active in your company. A save removes it."
    : `${count} saved participants are no longer active in your company. A save removes them.`;
}

interface WizardNoticesProps {
  step: number;
  removed: number;
  /** What did not happen: "The cycle was not saved", "...not launched", or "...not cancelled". */
  title: string;
  message: string;
  notes: readonly string[];
}

/** What HR must read before the next move: saved participants that a save removes, and why a save failed. */
export function WizardNotices({ step, removed, title, message, notes }: WizardNoticesProps) {
  const showRemoved = removed > 0 && (step === 2 || step === REVIEW_STEP);
  const failure = [message, ...notes].filter(Boolean).join(" ");
  return (
    <>
      {showRemoved && (
        <Alert role="status">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertDescription>{removedNote(removed)}</AlertDescription>
        </Alert>
      )}
      {failure && (
        <Alert variant="destructive" role="alert">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
