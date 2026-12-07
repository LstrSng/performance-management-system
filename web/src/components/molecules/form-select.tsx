import { useId } from "react";
import { cn } from "cn";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FormSelectProps<Value extends string> {
  /** Set it when an error summary must link to this control. */
  id?: string;
  label: string;
  value: Value | null;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
  description?: string;
  /** Inline error message. Also marks the control invalid. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Extra classes for the trigger, merged over the defaults. */
  className?: string;
  /** Shown while no listed option is chosen. */
  placeholder?: string;
}

export function FormSelect<Value extends string>({
  id: idProp,
  label,
  value,
  options,
  onChange,
  description,
  error,
  required,
  disabled,
  className,
  placeholder = "Select an option",
}: FormSelectProps<Value>) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy =
    [description && descriptionId, error && errorId]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Field className="min-w-0" data-invalid={error ? true : undefined}>
      {/* gap-0: the required mark sits right after the label, with no space. */}
      <FieldLabel htmlFor={id} className="gap-0 text-pms-label">
        {label}
        {required && (
          <span
            aria-hidden="true"
            data-slot="required-mark"
            className="text-(color:--pms-feedback-error)"
          >
            *
          </span>
        )}
      </FieldLabel>
      <Select<Value>
        value={value}
        disabled={disabled}
        required={required}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn("min-h-pms-touch w-full min-w-0 rounded-pms-control", className)}
        >
          <SelectValue placeholder={placeholder}>
            {options.find((option) => option.value === value)?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
