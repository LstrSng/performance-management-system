"use client";

import { assessPlanWeekRequestSchema, type AssessPlanWeekRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResultAlert } from "@/features/pip/components/result-alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

interface AssessFormProps {
  /** Without a submitted update, the week is a missed update and needs its reason (Pip-010). */
  hasSubmittedUpdate: boolean;
  onAssess: (body: AssessPlanWeekRequestDto) => Promise<PipActionResult>;
}

/** Staff assessment of one week. The server derives met or not met from the target; staff do not choose it. */
export function AssessForm({ hasSubmittedUpdate, onAssess }: AssessFormProps) {
  const [actual, setActual] = useState("");
  const [remarks, setRemarks] = useState("");
  const [missedReason, setMissedReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<PipActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const parsed = assessPlanWeekRequestSchema.safeParse({
      verifiedActual: actual.trim() === "" ? undefined : Number(actual),
      remarks,
      missedReason: hasSubmittedUpdate ? null : missedReason,
    });
    const found: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
    if (actual.trim() === "") found.verifiedActual = "Enter the verified actual.";
    if (!hasSubmittedUpdate && missedReason.trim() === "") found.missedReason = "Explain why the weekly update is missing.";
    setErrors(found);
    if (!parsed.success || Object.keys(found).length > 0) return;
    const body = parsed.data;
    startTransition(async () => {
      const outcome = await onAssess(body);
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
        submit();
      }}
    >
      <ResultAlert result={result} />
      <p className="text-pms-label text-muted-foreground">
        {hasSubmittedUpdate
          ? "The result follows the target: met or not met."
          : "No update was submitted: the week is recorded as a missed update."}
      </p>
      <FormField label="Verified Actual" required error={errors.verifiedActual}>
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
      {!hasSubmittedUpdate && (
        <FormField label="Missed Update Reason" required error={errors.missedReason}>
          {(control) => <Textarea {...control} rows={2} value={missedReason} onChange={(event) => setMissedReason(event.currentTarget.value)} />}
        </FormField>
      )}
      <div>
        <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
          Assess Week
        </Button>
      </div>
    </form>
  );
}
