"use client";

import type { CancelPlanRequestDto, ClosePlanRequestDto, PipStatus } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { ReasonDialog } from "@/components/molecules/reason-dialog";
import { Button } from "@/components/ui/button";
import { ResultAlert } from "@/features/pip/components/result-alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

interface OutcomePanelProps {
  state: PipStatus;
  onClose: (body: ClosePlanRequestDto) => Promise<PipActionResult>;
  onCancel: (body: CancelPlanRequestDto) => Promise<PipActionResult>;
}

const OPEN: readonly PipStatus[] = ["awaiting_planning", "draft", "active"];

/**
 * The end of a plan (Pip-012). Closing needs a note, and the API names every blocker; the result
 * follows the latest week of each chain. Cancelling needs a reason. Both make the plan read-only.
 */
export function OutcomePanel({ state, onClose, onCancel }: OutcomePanelProps) {
  const [dialog, setDialog] = useState<"close" | "cancel" | null>(null);
  const [result, setResult] = useState<PipActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  if (!OPEN.includes(state)) return null;

  function run(action: () => Promise<PipActionResult>) {
    setDialog(null);
    setResult(null);
    startTransition(async () => setResult(await action()));
  }

  return (
    <section className="grid gap-4 rounded-pms-card border border-border bg-card p-4" aria-labelledby="plan-outcome">
      <h3 id="plan-outcome" className="text-pms-section-title">
        End the Plan
      </h3>
      <ResultAlert result={result} />
      <div className="flex flex-wrap gap-2">
        {state === "active" && (
          <Button className="min-h-pms-touch" disabled={isPending} onClick={() => setDialog("close")}>
            Close Plan
          </Button>
        )}
        <Button variant="outline" className="min-h-pms-touch" disabled={isPending} onClick={() => setDialog("cancel")}>
          Cancel Plan
        </Button>
      </div>
      <ReasonDialog
        open={dialog === "close"}
        title="Close Plan?"
        description="Every week must be assessed. The outcome follows the latest week of each chain, and the plan becomes read-only."
        reasonLabel="Completion Note"
        confirmLabel="Close Plan"
        onClose={() => setDialog(null)}
        onConfirm={(note) => run(() => onClose({ completionNote: note }))}
      />
      <ReasonDialog
        open={dialog === "cancel"}
        title="Cancel Plan?"
        description="The plan ends without an outcome and becomes read-only. The employee still sees it."
        reasonLabel="Reason for Cancelling"
        confirmLabel="Cancel Plan"
        onClose={() => setDialog(null)}
        onConfirm={(reason) => run(() => onCancel({ cancelReason: reason }))}
      />
    </section>
  );
}
