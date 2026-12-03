"use client";

import type { ReturnPlanWeekRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { ReasonDialog } from "@/components/molecules/reason-dialog";
import { Button } from "@/components/ui/button";
import { ResultAlert } from "@/features/pip/components/result-alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

/** Staff send a submitted update back for a correction, with a reason the employee reads (Pip-009). */
export function ReturnButton({ onReturn }: { onReturn: (body: ReturnPlanWeekRequestDto) => Promise<PipActionResult> }) {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<PipActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  return (
    <div className="grid gap-2">
      <ResultAlert result={result} />
      <div>
        <Button variant="outline" className="min-h-pms-touch" disabled={isPending} onClick={() => setIsOpen(true)}>
          Return Update
        </Button>
      </div>
      <ReasonDialog
        open={isOpen}
        title="Return Update?"
        description="The employee can correct the update and submit it again."
        reasonLabel="Reason for Returning"
        confirmLabel="Return Update"
        onClose={() => setIsOpen(false)}
        onConfirm={(reason) => {
          setIsOpen(false);
          startTransition(async () => setResult(await onReturn({ returnedReason: reason })));
        }}
      />
    </div>
  );
}
