"use client";

import { KPI_DIRECTIONS, type KpiDirection, type PlanWeekRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { FormSelect } from "@/components/molecules/form-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { KPI_DIRECTION_LABELS } from "@/constants/domain-labels";
import type { PipActionResult } from "@/features/pip/services/pip-actions";
import { EMPTY_WEEK, weekEndOf, weekRequestOf, type WeekDraft } from "@/features/pip/services/plan-forms";
import { formatWorkspaceDate } from "@/utils/workspace-date";

const NO_SOURCE = "none";

interface WeekFormProps {
  /** The failed indicators a week may cover. Empty on a manual plan. */
  sources: readonly { sourceId: string; label: string }[];
  /** In an active plan a new week must cover an indicator (Pip-008). */
  isSourceRequired?: boolean;
  /** A follow-up of this week (Pip-011): it keeps the indicator of the week, starts after it, and needs a reason. */
  followUpOf?: { weekId: string; sourceId: string | null };
  /** A planned week to edit before the plan starts. */
  draft?: WeekDraft;
  onSave: (body: PlanWeekRequestDto) => Promise<PipActionResult>;
}

const TEXT_FIELDS = [
  { name: "focus", label: "Focus" },
  { name: "unit", label: "Unit" },
] as const;

/** One seven-day week of a plan (Pip-006). The end date follows the start date. */
export function WeekForm({ sources, isSourceRequired = false, followUpOf, draft, onSave }: WeekFormProps) {
  const [values, setValues] = useState<WeekDraft>(draft ?? EMPTY_WEEK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const set = (name: keyof WeekDraft) => (value: string) => setValues((current) => ({ ...current, [name]: value }));
  const endDate = weekEndOf(values.startDate);
  const sourceOptions = [...(isSourceRequired ? [] : [{ value: NO_SOURCE, label: "No indicator" }]), ...sources.map((source) => ({ value: source.sourceId, label: source.label }))];

  function submit() {
    const checked = weekRequestOf(followUpOf ? { ...values, sourceId: followUpOf.sourceId ?? "" } : values, followUpOf?.weekId ?? null);
    const found = { ...(checked.errors ?? {}) };
    if (isSourceRequired && values.sourceId === "") found.sourceId = "Choose the indicator this week covers.";
    setErrors(found);
    setMessage("");
    if (!checked.body || Object.keys(found).length > 0) return;
    const body = checked.body;
    startTransition(async () => {
      const result = await onSave(body);
      setErrors(result.fieldErrors);
      setMessage(result.message ?? "");
      if (!result.message && !draft) setValues(EMPTY_WEEK);
    });
  }

  let submitLabel = "Plan Week";
  if (followUpOf) submitLabel = "Add Follow-up Week";
  else if (draft) submitLabel = "Save Week";

  return (
    <form
      noValidate
      className="grid max-w-pms-copy gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {message && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {!followUpOf && (sources.length > 0 || isSourceRequired) && (
        <FormSelect
          label="Failed Indicator"
          required={isSourceRequired}
          value={values.sourceId === "" ? (isSourceRequired ? null : NO_SOURCE) : values.sourceId}
          options={sourceOptions}
          onChange={(value) => set("sourceId")(value === NO_SOURCE ? "" : value)}
          error={errors.sourceId}
        />
      )}
      {TEXT_FIELDS.map((field) => (
        <FormField key={field.name} label={field.label} required error={errors[field.name]}>
          {(control) => (
            <Input
              {...control}
              className="min-h-pms-touch rounded-pms-control"
              value={values[field.name]}
              onChange={(event) => set(field.name)(event.currentTarget.value)}
            />
          )}
        </FormField>
      ))}
      <FormField label="Goal" required error={errors.goalDescription}>
        {(control) => (
          <Textarea {...control} rows={3} value={values.goalDescription} onChange={(event) => set("goalDescription")(event.currentTarget.value)} />
        )}
      </FormField>
      <FormField label="Target" required error={errors.targetValue}>
        {(control) => (
          <Input
            {...control}
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            className="min-h-pms-touch rounded-pms-control tabular-nums"
            value={values.targetValue}
            onChange={(event) => set("targetValue")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormSelect<KpiDirection>
        label="Direction"
        required
        value={values.direction === "" ? null : values.direction}
        options={KPI_DIRECTIONS.map((direction) => ({ value: direction, label: KPI_DIRECTION_LABELS[direction] }))}
        onChange={set("direction")}
        error={errors.direction}
      />
      <FormField label="Start Date" required error={errors.startDate ?? errors.endDate}>
        {(control) => (
          <Input
            {...control}
            type="date"
            className="min-h-pms-touch rounded-pms-control"
            value={values.startDate}
            onChange={(event) => set("startDate")(event.currentTarget.value)}
          />
        )}
      </FormField>
      {endDate && <p className="text-pms-label text-muted-foreground">Ends on {formatWorkspaceDate(`${endDate}T00:00:00+08:00`)}</p>}
      <FormField label="Actions and Deliverables" error={errors.actions}>
        {(control) => <Textarea {...control} rows={3} value={values.actions} onChange={(event) => set("actions")(event.currentTarget.value)} />}
      </FormField>
      <FormField label="Support" error={errors.support}>
        {(control) => <Textarea {...control} rows={2} value={values.support} onChange={(event) => set("support")(event.currentTarget.value)} />}
      </FormField>
      {followUpOf && (
        <FormField label="Reason for Follow-up" required error={errors.followUpReason}>
          {(control) => (
            <Textarea {...control} rows={2} value={values.followUpReason} onChange={(event) => set("followUpReason")(event.currentTarget.value)} />
          )}
        </FormField>
      )}
      <div>
        <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
