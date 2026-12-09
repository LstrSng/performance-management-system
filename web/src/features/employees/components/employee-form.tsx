"use client";

import { useEffect, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { BLOOD_TYPES, GENDERS, MARITAL_STATUSES } from "@pms/shared-types";

import { FormField } from "@/components/molecules/form-field";
import { FormSection } from "@/components/molecules/form-section";
import { FormSelect } from "@/components/molecules/form-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { GENDER_LABELS, MARITAL_STATUS_LABELS } from "@/constants/domain-labels";
import {
  EMPLOYEE_CONTROL_CLASS,
  EMPLOYEE_DIALOG_BODY_CLASS,
  EMPLOYEE_DIALOG_FOOTER_CLASS,
} from "@/features/employees/components/employee-dialog-classes";
import { EmployeeManagerCombobox } from "@/features/employees/components/employee-manager-combobox";
import { EmployeePhotoField } from "@/features/employees/components/employee-photo-field";
import {
  EMPLOYEE_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  optionsOf,
} from "@/features/employees/services/employee-options";
import type { EmployeeRecord } from "@/features/employees/services/employee-records";
import {
  READ_ONLY_EMPLOYEE_FIELDS,
  createEmployeeRequestSchema,
  updateEmployeeRequestSchema,
  type EmployeeDraft,
  type EmployeeField,
} from "@/features/employees/services/employee-requests";
import type { SaveEmployeeResult } from "@/features/employees/services/save-employee";
import {
  withCurrentOption,
  type LookupOption,
  type Lookups,
} from "@/features/lookups/services/lookup-types";

const GENDER_OPTIONS = optionsOf(GENDERS, GENDER_LABELS);
const MARITAL_STATUS_OPTIONS = optionsOf(MARITAL_STATUSES, MARITAL_STATUS_LABELS);
const BLOOD_TYPE_OPTIONS = optionsOf(BLOOD_TYPES);

/**
 * The schemas check the draft as typed. `raw` keeps the values as text, so the
 * server action gets the same draft and parses it again with the same schema.
 * The draft holds every field as text (a choice can be ""), while the schema
 * input types name the allowed values, so each resolver is widened to the draft.
 */
const RESOLVERS: Record<EmployeeFormProps["mode"], Resolver<EmployeeDraft>> = {
  create: zodResolver(createEmployeeRequestSchema, undefined, { raw: true }) as unknown as Resolver<EmployeeDraft>,
  edit: zodResolver(updateEmployeeRequestSchema, undefined, { raw: true }) as unknown as Resolver<EmployeeDraft>,
};

interface EmployeeFormProps {
  mode: "create" | "edit";
  initialDraft: EmployeeDraft;
  /** The pick lists for company and user type. */
  lookups: Lookups;
  /** The server action that saves the draft. */
  onSubmit: (draft: EmployeeDraft) => Promise<SaveEmployeeResult>;
  onSaved: (employee: EmployeeRecord) => void;
  onCancel: () => void;
  /** Told whether the fields differ from where they started; told false when the form closes. */
  onDirtyChange?: (isDirty: boolean) => void;
}

/**
 * The employee fields, laid out as the body and footer of a dialog. react-hook-form
 * runs the request schema: a field is checked when it loses focus, then on each
 * change. Required fields follow the NOT NULL columns. In edit mode the read-only
 * fields show their value but cannot change, and they are not sent.
 */
export function EmployeeForm({
  mode,
  initialDraft,
  lookups,
  onSubmit,
  onSaved,
  onCancel,
  onDirtyChange,
}: EmployeeFormProps) {
  const isEdit = mode === "edit";
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
  // HR creates employees in their own company only: with one company, it is chosen already.
  // A manager starts today unless HR picks a later day (browser time zone; the backend checks its own today).
  const defaultValues = isEdit
    ? initialDraft
    : {
        ...initialDraft,
        company: initialDraft.company || (lookups.companies.length === 1 ? (lookups.companies[0]?.value ?? "") : ""),
        managerEffectiveDate: initialDraft.managerEffectiveDate || today,
        userType: initialDraft.userType || "USER",
      };
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EmployeeDraft>({
    mode: "onTouched",
    defaultValues,
    resolver: RESOLVERS[mode],
  });
  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);
  const readOnly = (field: EmployeeField) =>
    isEdit && (READ_ONLY_EMPLOYEE_FIELDS as readonly EmployeeField[]).includes(field);

  const submit = handleSubmit(
    async (draft) => {
      const result = await onSubmit(draft);
      if (result.ok) {
        onSaved(result.employee);
        return;
      }
      // 400 names the rejected fields and 409 the taken key: show them on the inputs.
      const fieldErrors = Object.entries(result.fieldErrors);
      for (const [field, message] of fieldErrors) {
        if (message) setError(field as EmployeeField, { type: "server", message });
      }
      if (fieldErrors.length === 0) toast.error(result.message);
    },
  );

  /** A field the server fills or that cannot change: shown, never registered or sent. */
  function fixed(label: string, value: string, extra: { placeholder?: string; description?: string } = {}) {
    return (
      <FormField label={label} description={extra.description}>
        {(controlProps) => (
          <Input {...controlProps} value={value} placeholder={extra.placeholder} readOnly disabled className={EMPLOYEE_CONTROL_CLASS} />
        )}
      </FormField>
    );
  }

  function text(
    field: EmployeeField,
    label: string,
    extra: {
      required?: boolean;
      type?: string;
      inputMode?: "numeric" | "tel" | "email";
      autoComplete?: string;
      description?: string;
      digitsOnly?: boolean;
      min?: string;
    } = {},
  ): ReactNode {
    if (readOnly(field)) return fixed(label, initialDraft[field]);
    const registration = register(field);
    return (
      <FormField label={label} required={extra.required} description={extra.description} error={errors[field]?.message}>
        {(controlProps) => (
          <Input
            {...controlProps}
            {...registration}
            onChange={(event) => {
              if (extra.digitsOnly) event.target.value = event.target.value.replace(/\D/g, "");
              return registration.onChange(event);
            }}
            type={extra.type ?? "text"}
            inputMode={extra.inputMode}
            autoComplete={extra.autoComplete}
            min={extra.min}
            className={EMPLOYEE_CONTROL_CLASS}
          />
        )}
      </FormField>
    );
  }

  function choice(
    field: EmployeeField,
    label: string,
    choices: readonly LookupOption[],
    { required = false, placeholder }: { required?: boolean; placeholder?: string } = {},
  ) {
    if (readOnly(field)) return fixed(label, initialDraft[field]);
    const listed = (value: string) => choices.some((option) => option.value === value);
    return (
      <Controller
        name={field}
        control={control}
        render={({ field: { value, onChange, onBlur }, fieldState }) => (
          <FormSelect
            label={label}
            value={listed(value) ? value : null}
            placeholder={placeholder}
            options={choices}
            required={required}
            error={fieldState.error?.message}
            className={EMPLOYEE_CONTROL_CLASS}
            onChange={(next) => {
              onChange(next);
              onBlur();
            }}
          />
        )}
      />
    );
  }

  /** A lookup field. The saved value stays listed even when the lookup no longer has it. */
  function lookup(
    field: EmployeeField,
    label: string,
    options: readonly LookupOption[],
    extra: { required?: boolean } = {},
  ) {
    return choice(field, label, withCurrentOption(options, initialDraft[field]), extra);
  }

  return (
    <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col" aria-busy={isSubmitting || undefined}>
      <div className={EMPLOYEE_DIALOG_BODY_CLASS}>
        <FormSection
          title="Personal Information"
          description={isEdit ? "Id, code, and company cannot change after create." : undefined}
        >
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {fixed("Employee id", initialDraft.id, { placeholder: isEdit ? undefined : "Auto-generated" })}
            {text("employeeCode", "Employee code", { required: true })}
            {!isEdit &&
              fixed("HRDotNet id", "", {
                description: "Disabled for now.",
              })}
            {text("email", "Email", { required: true, type: "email", inputMode: "email" })}
            {text("firstName", "First name", { required: true })}
            {text("middleName", "Middle name")}
            {text("lastName", "Last name", { required: true })}
            {text("suffix", "Suffix")}
          </div>
        </FormSection>
        <FormSection title="Employment">
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {text("company", "Company", { required: true })}
            {text("department", "Department", { required: true })}
            {text("branch", "Branch", { required: true })}
            {text("division", "Division")}
            {text("position", "Position", { required: true })}
            {choice("employmentStatus", "Employment status", EMPLOYMENT_STATUS_OPTIONS, { required: true })}
            {!isEdit && (
              <Controller
                name="managerId"
                control={control}
                render={({ field: { onChange, onBlur }, fieldState }) => (
                  <EmployeeManagerCombobox required onChange={onChange} onBlur={onBlur} error={fieldState.error?.message} />
                )}
              />
            )}
      
            {!isEdit
              ? lookup("userType", "User Type", lookups["user-types"], { required: true })
              : initialDraft.userType
                ? lookup("userType", "User Type", lookups["user-types"], { required: true })
                : fixed("User Type", "")}
            {choice("status", "Status", EMPLOYEE_STATUS_OPTIONS, { required: true })}
            {!isEdit && (
              <div data-testid="manager-effective-date" className="min-w-0 sm:col-start-2">
                {text("managerEffectiveDate", "Assignment effective date", { required: true, type: "date", min: today })}
              </div>
            )}
          </div>
        </FormSection>
        <FormSection title="Additional Information">
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {text("mobileNumber", "Mobile number", { type: "tel", inputMode: "numeric", digitsOnly: true })}
            {choice("gender", "Gender", GENDER_OPTIONS, { placeholder: "" })}
            {text("birthDate", "Birth date", { type: "date" })}
            {text("placeOfBirth", "Place of birth")}
            {choice("maritalStatus", "Marital status", MARITAL_STATUS_OPTIONS, { placeholder: "" })}
            {text("nationality", "Nationality")}
            {text("religion", "Religion")}
            {choice("bloodType", "Blood type", BLOOD_TYPE_OPTIONS, { placeholder: "" })}
          </div>
          <Controller
            name="photo"
            control={control}
            render={({ field: { value, onChange, onBlur }, fieldState }) => (
              <EmployeePhotoField
                value={value}
                savedPhotoUrl={initialDraft.photoUrl}
                error={fieldState.error?.message}
                onChange={onChange}
                onBlur={onBlur}
              />
            )}
          />
        </FormSection>
      </div>
      <div className={EMPLOYEE_DIALOG_FOOTER_CLASS}>
        <Button type="button" variant="outline" className="min-h-pms-touch" disabled={isSubmitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="min-h-pms-touch" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Create employee"}
        </Button>
      </div>
    </form>
  );
}
