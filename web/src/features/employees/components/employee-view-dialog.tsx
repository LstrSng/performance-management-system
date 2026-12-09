"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, UserCogIcon } from "lucide-react";

import { StatusBadge } from "@/components/atoms/status-badge";
import type { DefinitionItem } from "@/components/molecules/definition-grid";
import { PersonCell } from "@/components/molecules/person-cell";
import { UnsavedChangesDialog } from "@/components/molecules/unsaved-changes-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYEE_STATUS_TONES,
  EMPLOYMENT_STATUS_LABELS,
  GENDER_LABELS,
  MARITAL_STATUS_LABELS,
} from "@/constants/domain-labels";
import {
  EMPLOYEE_DIALOG_BODY_CLASS,
  EMPLOYEE_DIALOG_CLASS,
  EMPLOYEE_DIALOG_FOOTER_CLASS,
  EMPLOYEE_DIALOG_HEADER_CLASS,
} from "@/features/employees/components/employee-dialog-classes";
import { EmployeeAssignManagerDialog } from "@/features/employees/components/employee-assign-manager-dialog";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { EMPTY_VALUE, employeeFullName, type EmployeeRecord } from "@/features/employees/services/employee-records";
import { draftFromEmployee } from "@/features/employees/services/employee-requests";
import { updateEmployee } from "@/features/employees/services/save-employee";
import { lookupLabel, type LookupOption, type Lookups } from "@/features/lookups/services/lookup-types";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes-warning";

interface EmployeeViewDialogProps {
  /** The employee to show, or the reason it could not be read. */
  employee: EmployeeRecord | "not_found" | "unavailable";
  /** Administrators see the Edit button. The backend still checks the role. */
  canEdit: boolean;
  /** The pick lists of the edit form. */
  lookups: Lookups;
  /** The list URL without the employee, opened when the modal closes. */
  closeHref: string;
}

/** An empty column is "" here; the view shows it as "--" (display only, nothing is saved). */
function sections(
  employee: EmployeeRecord,
  userTypes: readonly LookupOption[],
): { title: string; items: DefinitionItem[] }[] {
  const value = (text: string | null) => text ?? "";
  return [
    {
      title: "Personal Information",
      items: [
        { label: "Employee id", value: employee.id },
        { label: "Employee code", value: employee.employeeCode },
        { label: "Email", value: employee.email },
        { label: "First name", value: employee.firstName },
        { label: "Middle name", value: value(employee.middleName) },
        { label: "Last name", value: employee.lastName },
        { label: "Suffix", value: value(employee.suffix) },
      ],
    },
    {
      title: "Employment",
      items: [
        { label: "Company", value: employee.company },
        { label: "Department", value: employee.department },
        { label: "Branch", value: employee.branch },
        { label: "Division", value: value(employee.division) },
        { label: "Position", value: value(employee.position) },
        { label: "Employment status", value: EMPLOYMENT_STATUS_LABELS[employee.employmentStatus] },
        { label: "Manager", value: employee.performanceManager?.name ?? "" },
        { label: "User Type", value: employee.userType ? lookupLabel(userTypes, employee.userType) : "" },
      ],
    },
    {
      title: "Additional Information",
      items: [
        { label: "Mobile number", value: value(employee.mobileNumber) },
        { label: "Gender", value: employee.gender ? GENDER_LABELS[employee.gender] : "" },
        { label: "Birth date", value: value(employee.birthDate) },
        { label: "Place of birth", value: value(employee.placeOfBirth) },
        { label: "Marital status", value: employee.maritalStatus ? MARITAL_STATUS_LABELS[employee.maritalStatus] : "" },
        { label: "Nationality", value: value(employee.nationality) },
        { label: "Religion", value: value(employee.religion) },
        { label: "Blood type", value: value(employee.bloodType) },
      ],
    },
  ];
}

/**
 * The details of one employee, opened from the list. Each section is a bordered
 * card; labels are small and muted and values bold, as in the sample, so the
 * scrolling grid body it lets the rows shrink and cut the values off.
 * Administrators can edit them here.
 */
export function EmployeeViewDialog({ employee, canEdit, lookups, closeHref }: EmployeeViewDialogProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  // Where Discard Changes goes: back to the details (Cancel) or out of the modal (X, Escape, outside click).
  const [leaveTo, setLeaveTo] = useState<"details" | "list" | null>(null);
  const sectionId = useId();
  const record = typeof employee === "string" ? null : employee;
  useUnsavedChangesWarning(isDirty);

  function close() {
    router.replace(closeHref, { scroll: false });
  }

  function goTo(to: "details" | "list") {
    setLeaveTo(null);
    if (to === "details") setIsEditing(false);
    else close();
  }

  function leave(to: "details" | "list") {
    if (isDirty) setLeaveTo(to);
    else goTo(to);
  }

  return (
    <>
      {/* One dialog at a time: the details hide while Assign Manager is open, then come back. */}
      <Dialog
        open={!isAssigning}
        onOpenChange={(open) => {
          if (!open) leave("list");
        }}
      >
        <DialogContent className={EMPLOYEE_DIALOG_CLASS}>
          <DialogHeader className={EMPLOYEE_DIALOG_HEADER_CLASS}>
            <DialogTitle className="text-pms-section-title">{isEditing ? "Edit Employee" : "Employee Details"}</DialogTitle>
            <DialogDescription>
              {record
                ? isEditing
                  ? "Update this employee's information. Fields with * are required."
                  : "The personal, work, and other information used in this employee's performance reviews."
                : employee === "not_found"
                  ? "This employee could not be found."
                  : "We could not load this employee. Try again in a few minutes."}
            </DialogDescription>
          </DialogHeader>

          {!isEditing && (
            <>
              {record && (
                <div className={EMPLOYEE_DIALOG_BODY_CLASS}>
                  <div data-testid="employee-profile" className="flex min-w-0 items-center justify-between gap-3">
                    <PersonCell
                      name={employeeFullName(record)}
                      subtitle={record.position ?? undefined}
                      avatarUrl={record.photoUrl ?? undefined}
                    />
                    <StatusBadge label={EMPLOYEE_STATUS_LABELS[record.status]} tone={EMPLOYEE_STATUS_TONES[record.status]} />
                  </div>
                  {sections(record, lookups["user-types"]).map((section, index) => (
                    <section
                      key={section.title}
                      aria-labelledby={`${sectionId}-${index}`}
                      className="min-w-0 rounded-pms-card border border-border"
                    >
                      <h3
                        id={`${sectionId}-${index}`}
                        className="rounded-t-pms-card border-b border-border bg-muted/50 px-4 py-2 text-pms-label font-semibold"
                      >
                        {section.title}
                      </h3>
                      <dl className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
                        {section.items.map((item) => (
                          <div key={item.label} className="grid min-w-0 content-start gap-0.5">
                            <dt className="text-xs text-muted-foreground">{item.label}</dt>
                            <dd className="min-h-5 text-pms-table font-semibold wrap-break-word">{item.value === "" ? EMPTY_VALUE : item.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  ))}
                </div>
              )}
              {/* The X at the top closes the details, so the footer holds only the admin actions. */}
              {canEdit && record?.guid && (
                <div className={EMPLOYEE_DIALOG_FOOTER_CLASS}>
                  <Button type="button" variant="outline" className="min-h-pms-touch" onClick={() => setIsAssigning(true)}>
                    <UserCogIcon aria-hidden="true" data-icon="inline-start" />
                    {record.performanceManager ? "Reassign Manager" : "Assign Manager"}
                  </Button>
                  <Button type="button" className="min-h-pms-touch" onClick={() => setIsEditing(true)}>
                    <PencilIcon aria-hidden="true" data-icon="inline-start" />
                    Edit Employee
                  </Button>
                </div>
              )}
            </>
          )}

          {record?.guid && isEditing && (
            <EmployeeForm
              mode="edit"
              initialDraft={draftFromEmployee(record)}
              lookups={lookups}
              onSubmit={(draft) => updateEmployee(record.guid, draft)}
              onSaved={() => {
                setIsEditing(false);
                toast.success("Employee updated");
                router.refresh();
              }}
              onCancel={() => leave("details")}
              onDirtyChange={setIsDirty}
            />
          )}
          <UnsavedChangesDialog
            open={leaveTo !== null}
            onStay={() => setLeaveTo(null)}
            onLeave={() => leaveTo && goTo(leaveTo)}
          />
        </DialogContent>
      </Dialog>
      {record?.guid && (
        <EmployeeAssignManagerDialog
          open={isAssigning}
          onOpenChange={setIsAssigning}
          employee={{
            guid: record.guid,
            name: employeeFullName(record),
            employeeCode: record.employeeCode,
            department: record.department,
            position: record.position,
            currentManager: record.performanceManager?.name ?? null,
          }}
          currentManager={
            record.performanceManager
              ? { ...record.performanceManager, employeeCode: "", department: "", position: null, currentManager: null }
              : null
          }
        />
      )}
    </>
  );
}
