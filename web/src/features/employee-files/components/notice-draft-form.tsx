"use client";

import type { SaveNteRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { toastSaved } from "@/components/molecules/saved-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { noticeRequestOf, type NoticeDraft } from "@/features/employee-files/services/file-requests";
import type { FormActionResult } from "@/types/form-action";

interface NoticeDraftFormProps {
  employeeId: string;
  /** Today in Manila, "YYYY-MM-DD": the earliest deadline. */
  today: string;
  /** A saved draft to edit. Without it the form starts a new draft. */
  draft?: { [Key in keyof NoticeDraft]: string | null };
  onSave: (body: SaveNteRequestDto) => Promise<FormActionResult>;
}

const EMPTY: NoticeDraft = { category: "", subject: "", body: "", explanationDeadline: "", incidentDate: "", incidentReference: "" };

const TEXT_FIELDS = [
  { name: "category", label: "Category" },
  { name: "subject", label: "Subject" },
] as const;

/** A notice draft of HR (Doc-003). Saving keeps it hidden from the employee until HR issues it. */
export function NoticeDraftForm({ employeeId, today, draft, onSave }: NoticeDraftFormProps) {
  const [values, setValues] = useState<NoticeDraft>(() =>
    draft
      ? {
          category: draft.category ?? "",
          subject: draft.subject ?? "",
          body: draft.body ?? "",
          explanationDeadline: draft.explanationDeadline ?? "",
          incidentDate: draft.incidentDate ?? "",
          incidentReference: draft.incidentReference ?? "",
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const set = (name: keyof NoticeDraft) => (value: string) => setValues((current) => ({ ...current, [name]: value }));

  function submit() {
    const checked = noticeRequestOf(employeeId, values, today);
    setErrors(checked.errors ?? {});
    setMessage("");
    if (!checked.body) return;
    const body = checked.body;
    startTransition(async () => {
      const result = await onSave(body);
      setErrors(result.fieldErrors);
      setMessage(result.message ?? "");
      if (result.message || Object.keys(result.fieldErrors).length > 0) return;
      if (draft) {
        toastSaved("Successfully Updated!", "The notice draft has been successfully updated.");
        return;
      }
      setValues(EMPTY);
      toastSaved("Successfully Saved!", "The notice has been successfully saved as a draft.");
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
      <FormField label="Notice" required error={errors.body}>
        {(control) => <Textarea {...control} rows={6} value={values.body} onChange={(event) => set("body")(event.currentTarget.value)} />}
      </FormField>
      <FormField label="Explanation Deadline" required error={errors.explanationDeadline}>
        {(control) => (
          <Input
            {...control}
            type="date"
            min={today}
            className="min-h-pms-touch rounded-pms-control"
            value={values.explanationDeadline}
            onChange={(event) => set("explanationDeadline")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Incident Date" error={errors.incidentDate}>
        {(control) => (
          <Input
            {...control}
            type="date"
            className="min-h-pms-touch rounded-pms-control"
            value={values.incidentDate}
            onChange={(event) => set("incidentDate")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Incident Reference" error={errors.incidentReference}>
        {(control) => (
          <Input
            {...control}
            className="min-h-pms-touch rounded-pms-control"
            value={values.incidentReference}
            onChange={(event) => set("incidentReference")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <div>
        <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
          {draft ? "Save Changes" : "Save Draft"}
        </Button>
      </div>
    </form>
  );
}
