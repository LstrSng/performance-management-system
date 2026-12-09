"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { RequiredMark } from "@/components/atoms/required-mark";
import { FormField } from "@/components/molecules/form-field";
import { UnsavedChangesDialog } from "@/components/molecules/unsaved-changes-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import {
  EMPLOYEE_CONTROL_CLASS,
  EMPLOYEE_DIALOG_BODY_CLASS,
  EMPLOYEE_DIALOG_CLASS,
  EMPLOYEE_DIALOG_FOOTER_CLASS,
  EMPLOYEE_DIALOG_HEADER_CLASS,
} from "@/features/employees/components/employee-dialog-classes";
import {
  assignManager,
  searchEmployeeChoices,
  type EmployeeChoice,
} from "@/features/employees/services/assign-manager";
import {
  managerAssignmentRequestSchema,
  type ManagerAssignmentDraft,
} from "@/features/employees/services/employee-requests";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes-warning";

const SEARCH_DELAY_MS = 300;

/** The rows of one lookup: the search result, with the chosen ones kept on top. */
export function useEmployeeChoices(search: string, activeOnly: boolean) {
  const [choices, setChoices] = useState<EmployeeChoice[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(async () => {
      const found = await searchEmployeeChoices(search, { activeOnly });
      if (isCurrent) setChoices(found);
    }, SEARCH_DELAY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [search, activeOnly]);

  return choices;
}

/** "MGR-001 · Operations · Department Manager", leaving out an empty position. */
export function managerDetails(choice: EmployeeChoice): string {
  return [choice.employeeCode, choice.department, choice.position]
    .filter(Boolean)
    .join(" · ");
}

/**
 * The search results in their own order: picking a row never moves it. With an
 * empty search, a chosen row that the results lack (a current manager past the
 * first page) is added on top. While searching, only the matches show (Lester, 2026-12-07).
 */
function withChosen(chosen: EmployeeChoice[], found: EmployeeChoice[], search: string): EmployeeChoice[] {
  if (search.trim()) return found;
  const foundIds = new Set(found.map((choice) => choice.guid));
  return [...chosen.filter((choice) => !foundIds.has(choice.guid)), ...found];
}

export function ChoiceLabel({
  name,
  details,
}: {
  name: string;
  details: string;
}) {
  return (
    <span className="grid min-w-0 gap-0.5">
      <span className="text-pms-table font-semibold">{name}</span>
      <span className="text-xs text-muted-foreground">{details}</span>
    </span>
  );
}

/** As in the sample: a label, a search box, then a bordered list with a divider between rows. */
const LOOKUP_CLASS = "grid min-w-0 content-start gap-2";
// A flex column, not a grid: in a scrolling grid the rows shrink and the text runs over the dividers.
const LOOKUP_LIST_CLASS =
  "flex max-h-72 min-h-0 flex-col divide-y divide-border overflow-y-auto rounded-pms-card border border-border px-3";
const CHOICE_CLASS =
  "flex min-h-pms-touch shrink-0 cursor-pointer items-start gap-3 py-3 [&>[data-slot]]:mt-0.5";

interface EmployeeAssignManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: EmployeeChoice;
  /** The employee's manager now. Given, the dialog reassigns, starting on this manager. */
  currentManager?: EmployeeChoice | null;
}

/**
 * Assign Manager for one employee: pick a manager and an effective date. With a
 * current manager it becomes Reassign Manager, starting on that manager. It
 * changes the PMS performance manager only. The backend checks the company,
 * self-assignment, the date, and reporting loops again.
 */
export function EmployeeAssignManagerDialog({
  open,
  onOpenChange,
  employee,
  currentManager = null,
}: EmployeeAssignManagerDialogProps) {
  const [isDirty, setIsDirty] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  useUnsavedChangesWarning(isDirty);

  function leave() {
    if (isDirty) setIsLeaving(true);
    else onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else leave();
      }}
    >
      <DialogContent className={EMPLOYEE_DIALOG_CLASS}>
        <DialogHeader className={EMPLOYEE_DIALOG_HEADER_CLASS}>
          <DialogTitle className="text-pms-section-title">
            {currentManager ? "Reassign Manager" : "Assign Manager"}
          </DialogTitle>
          <DialogDescription>
            {currentManager
              ? `Choose the new manager who will review ${employee.name}'s performance.`
              : `Choose the manager who will review ${employee.name}'s performance.`}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <AssignManagerForm
            employee={employee}
            currentManager={currentManager}
            onCancel={leave}
            onSaved={() => onOpenChange(false)}
            onDirtyChange={setIsDirty}
          />
        )}
        <UnsavedChangesDialog
          open={isLeaving}
          onStay={() => setIsLeaving(false)}
          onLeave={() => {
            setIsLeaving(false);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

interface AssignManagerFormProps {
  employee: EmployeeChoice;
  currentManager: EmployeeChoice | null;
  onCancel: () => void;
  onSaved: () => void;
  /** Told whether the pick or the date changed; told false when the form closes. */
  onDirtyChange: (isDirty: boolean) => void;
}

function AssignManagerForm({
  employee,
  currentManager,
  onCancel,
  onSaved,
  onDirtyChange,
}: AssignManagerFormProps) {
  const router = useRouter();
  // Today in the browser's time zone; the backend refuses a date before its own today.
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [managerSearch, setManagerSearch] = useState("");
  const [chosenManager, setChosenManager] = useState<EmployeeChoice[]>(
    currentManager ? [currentManager] : [],
  );
  // An employee cannot be their own manager, so they are not offered (Lester, 2026-12-07).
  const managers = withChosen(
    chosenManager,
    useEmployeeChoices(managerSearch, true),
    managerSearch,
  ).filter((choice) => choice.guid !== employee.guid);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ManagerAssignmentDraft>({
    mode: "onTouched",
    defaultValues: {
      employeeIds: [employee.guid],
      managerId: currentManager?.guid ?? "",
      effectiveDate: today,
    },
    resolver: zodResolver(managerAssignmentRequestSchema),
  });
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const submit = handleSubmit(
    async (draft) => {
      if (draft.managerId === currentManager?.guid) {
        setError("managerId", {
          type: "validate",
          message: "Choose a different manager",
        });
        return;
      }
      const result = await assignManager(draft);
      if (!result.ok) {
        const fieldErrors = Object.entries(result.fieldErrors);
        for (const [field, message] of fieldErrors) {
          setError(field as keyof typeof result.fieldErrors, { type: "server", message });
        }
        if (fieldErrors.length === 0) toast.error(result.message);
        return;
      }
      router.refresh();
      toast.success(currentManager ? "Manager reassigned" : "Manager assigned");
      onSaved();
    },
  );

  return (
    <form noValidate onSubmit={submit} className="contents">
      <div className={EMPLOYEE_DIALOG_BODY_CLASS}>
        <div className="grid gap-5">
          <Controller
            control={control}
            name="managerId"
            render={({ field }) => (
              <fieldset className={LOOKUP_CLASS}>
                <legend className="mb-2 text-pms-label text-muted-foreground">
                  Manager lookup
                  <RequiredMark />
                </legend>
                <Input
                  type="search"
                  aria-label="Search eligible managers"
                  placeholder="Search eligible managers…"
                  value={managerSearch}
                  onChange={(event) =>
                    setManagerSearch(event.currentTarget.value)
                  }
                  className={EMPLOYEE_CONTROL_CLASS}
                />
                {managers.length === 0 && managerSearch.trim() ? (
                  <p className={`${LOOKUP_LIST_CLASS} py-3 text-pms-label text-muted-foreground`}>
                    No active employee matches.
                  </p>
                ) : (
                  <RadioGroup
                    aria-label="Managers"
                    value={field.value}
                    onValueChange={(guid) => {
                      field.onChange(guid);
                      setChosenManager(
                        managers.filter((choice) => choice.guid === guid),
                      );
                    }}
                    className={`${LOOKUP_LIST_CLASS} gap-0`}
                  >
                    {managers.map((choice) => (
                      <label key={choice.guid} className={CHOICE_CLASS}>
                        <RadioGroupItem value={choice.guid} />
                        <ChoiceLabel
                          name={choice.name}
                          details={managerDetails(choice)}
                        />
                      </label>
                    ))}
                  </RadioGroup>
                )}
                {errors.managerId?.message && (
                  <FieldError>{errors.managerId.message}</FieldError>
                )}
              </fieldset>
            )}
          />
        </div>

        <div className="sm:w-1/2 sm:pe-2.5">
          <FormField
            label="Assignment effective date"
            required
            error={errors.effectiveDate?.message}
          >
            {(controlProps) => (
              <Input
                {...controlProps}
                {...register("effectiveDate")}
                type="date"
                min={today}
                className={EMPLOYEE_CONTROL_CLASS}
              />
            )}
          </FormField>
        </div>
      </div>
      <div className={EMPLOYEE_DIALOG_FOOTER_CLASS}>
        <Button
          type="button"
          variant="outline"
          className="min-h-pms-touch"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="min-h-pms-touch"
          disabled={isSubmitting}
        >
          {currentManager ? "Save Reassignment" : "Save Assignment"}
        </Button>
      </div>
    </form>
  );
}
