"use client";

import type { CreateManualPlanRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { FormSelect } from "@/components/molecules/form-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { PipActionResult } from "@/features/pip/services/pip-actions";
import { enrollRequestOf, type EnrollDraft } from "@/features/pip/services/plan-forms";

interface EnrollPlanFormProps {
  /** Active employees in the caller's scope, the caller left out. The API checks both again. */
  employees: readonly { employeeId: string; name: string }[];
  onEnroll: (body: CreateManualPlanRequestDto) => Promise<PipActionResult>;
}

const EMPTY: EnrollDraft = { employeeId: "", title: "", enrollmentReason: "" };

/** Manual enrollment by HR or the manager of the employee (Pip-003). The plan starts as a draft. */
export function EnrollPlanForm({ employees, onEnroll }: EnrollPlanFormProps) {
  const [values, setValues] = useState<EnrollDraft>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const set = (name: keyof EnrollDraft) => (value: string) => setValues((current) => ({ ...current, [name]: value }));

  function submit() {
    const checked = enrollRequestOf(values);
    setErrors(checked.errors ?? {});
    setMessage("");
    if (!checked.body) return;
    const body = checked.body;
    startTransition(async () => {
      const result = await onEnroll(body);
      setErrors(result.fieldErrors);
      setMessage(result.message ?? "");
      if (!result.message) setValues(EMPTY);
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
      {message && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <FormSelect
        label="Employee"
        required
        value={values.employeeId === "" ? null : values.employeeId}
        options={employees.map((person) => ({ value: person.employeeId, label: person.name }))}
        onChange={set("employeeId")}
        error={errors.employeeId}
      />
      <FormField label="Title" required error={errors.title}>
        {(control) => (
          <Input
            {...control}
            className="min-h-pms-touch rounded-pms-control"
            value={values.title}
            onChange={(event) => set("title")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Reason for Enrollment" required error={errors.enrollmentReason}>
        {(control) => (
          <Textarea {...control} rows={4} value={values.enrollmentReason} onChange={(event) => set("enrollmentReason")(event.currentTarget.value)} />
        )}
      </FormField>
      <div>
        <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
          Enroll Employee
        </Button>
      </div>
    </form>
  );
}
