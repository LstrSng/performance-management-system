"use client";

import { planWeekProgressRequestSchema, type PlanWeekProgressRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResultAlert } from "@/features/pip/components/result-alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

interface ProgressFormProps {
  /** On or after the last day of the week: the final submit is open (Pip-009). */
  canSubmit: boolean;
  /** A saved draft or a returned update to continue. */
  draft?: { progressActual: number | null; remarks: string | null };
  onSave: (body: PlanWeekProgressRequestDto) => Promise<PipActionResult>;
}

/** The employee's progress on one week: a draft during the week, the final submit from its last day. */
export function ProgressForm({ canSubmit, draft, onSave }: ProgressFormProps) {
  const [actual, setActual] = useState(draft?.progressActual === null || !draft ? "" : String(draft.progressActual));
  const [remarks, setRemarks] = useState(draft?.remarks ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<PipActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(isFinal: boolean) {
    // A blank actual is missing, never 0.
    const parsed = planWeekProgressRequestSchema.safeParse({
      progressActual: actual.trim() === "" ? undefined : Number(actual),
      remarks,
      isFinal,
    });
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
      if (actual.trim() === "") found.progressActual = "Enter the actual result.";
      setErrors(found);
      return;
    }
    setErrors({});
    const body = parsed.data;
    startTransition(async () => {
      const outcome = await onSave(body);
      setErrors(outcome.fieldErrors);
      setResult(outcome);
    });
  }

  return (
    <form
      noValidate
      className="grid max-w-pms-copy gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save(canSubmit);
      }}
    >
      <ResultAlert result={result} />
      <FormField label="Actual" required error={errors.progressActual}>
        {(control) => (
          <Input
            {...control}
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            className="min-h-pms-touch rounded-pms-control tabular-nums"
            value={actual}
            onChange={(event) => setActual(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Remarks" required error={errors.remarks}>
        {(control) => <Textarea {...control} rows={3} value={remarks} onChange={(event) => setRemarks(event.currentTarget.value)} />}
      </FormField>
      {!canSubmit && <p className="text-pms-label text-muted-foreground">You can submit on or after the last day of the week. Until then, save a draft.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="min-h-pms-touch" disabled={isPending} onClick={() => save(false)}>
          Save Draft
        </Button>
        {canSubmit && (
          <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
            Submit Progress
          </Button>
        )}
      </div>
    </form>
  );
}
