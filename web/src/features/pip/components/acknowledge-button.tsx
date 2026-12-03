"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { ResultAlert } from "@/features/pip/components/result-alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

/** The employee confirms they read the plan (Pip-001). It never holds their progress back. */
export function AcknowledgeButton({ onAcknowledge }: { onAcknowledge: () => Promise<PipActionResult> }) {
  const [result, setResult] = useState<PipActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  return (
    <div className="grid gap-2">
      <ResultAlert result={result} />
      <div>
        <Button className="min-h-pms-touch" disabled={isPending} onClick={() => startTransition(async () => setResult(await onAcknowledge()))}>
          Acknowledge Plan
        </Button>
      </div>
    </div>
  );
}
