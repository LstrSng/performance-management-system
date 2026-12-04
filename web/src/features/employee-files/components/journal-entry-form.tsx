"use client";

import type { CreateJournalEntryRequestDto } from "@pms/shared-types";
import { useState, useTransition } from "react";

import { FormField } from "@/components/molecules/form-field";
import { toastSaved } from "@/components/molecules/saved-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { journalRequestOf, type JournalDraft } from "@/features/employee-files/services/file-requests";
import type { FormActionResult } from "@/types/form-action";

interface JournalEntryFormProps {
  employeeId: string;
  /** Today in Manila, "YYYY-MM-DD": the first date of a new entry. */
  today: string;
  onAdd: (body: CreateJournalEntryRequestDto) => Promise<FormActionResult>;
}

/** A new journal entry of HR (Doc-002). It informs context only and never creates a rating. */
export function JournalEntryForm({ employeeId, today, onAdd }: JournalEntryFormProps) {
  const empty: JournalDraft = { entryDate: today, entryType: "", title: "", description: "" };
  const [values, setValues] = useState<JournalDraft>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const set = (name: keyof JournalDraft) => (value: string) => setValues((current) => ({ ...current, [name]: value }));

  function submit() {
    const checked = journalRequestOf(employeeId, values);
    setErrors(checked.errors ?? {});
    setMessage("");
    if (!checked.body) return;
    const body = checked.body;
    startTransition(async () => {
      const result = await onAdd(body);
      setErrors(result.fieldErrors);
      setMessage(result.message ?? "");
      if (result.message || Object.keys(result.fieldErrors).length > 0) return;
      setValues(empty);
      toastSaved("Successfully Added!", "The journal entry has been successfully added.");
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
      <p className="text-pms-label text-muted-foreground">An entry cannot be edited or deleted after you add it.</p>
      {message && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <FormField label="Entry Date" required error={errors.entryDate}>
        {(control) => (
          <Input
            {...control}
            type="date"
            className="min-h-pms-touch rounded-pms-control"
            value={values.entryDate}
            onChange={(event) => set("entryDate")(event.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Type" required error={errors.entryType}>
        {(control) => (
          <Input
            {...control}
            className="min-h-pms-touch rounded-pms-control"
            value={values.entryType}
            onChange={(event) => set("entryType")(event.currentTarget.value)}
          />
        )}
      </FormField>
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
      <FormField label="Description" required error={errors.description}>
        {(control) => (
          <Textarea {...control} rows={4} value={values.description} onChange={(event) => set("description")(event.currentTarget.value)} />
        )}
      </FormField>
      <div>
        <Button type="submit" className="min-h-pms-touch" disabled={isPending}>
          Add Entry
        </Button>
      </div>
    </form>
  );
}
