"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";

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
  EMPLOYEE_DIALOG_CLASS,
  EMPLOYEE_DIALOG_HEADER_CLASS,
} from "@/features/employees/components/employee-dialog-classes";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { buildEmployeeHref, DEFAULT_EMPLOYEE_PARAMS } from "@/features/employees/services/employee-list-params";
import { EMPTY_EMPLOYEE_DRAFT } from "@/features/employees/services/employee-requests";
import { createEmployee } from "@/features/employees/services/save-employee";
import type { Lookups } from "@/features/lookups/services/lookup-types";

export function EmployeeCreateDialog({ lookups }: { lookups: Lookups }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" className="min-h-pms-touch" onClick={() => setOpen(true)}>
        <PlusIcon aria-hidden="true" data-icon="inline-start" />
        Create Employee
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={EMPLOYEE_DIALOG_CLASS}>
          <DialogHeader className={EMPLOYEE_DIALOG_HEADER_CLASS}>
            <DialogTitle className="text-pms-section-title">Create Employee</DialogTitle>
            <DialogDescription>Add an employee to the performance management system. Fields with * are required.</DialogDescription>
          </DialogHeader>
          {open && (
            <EmployeeForm
              mode="create"
              initialDraft={EMPTY_EMPLOYEE_DRAFT}
              lookups={lookups}
              onSubmit={createEmployee}
              onSaved={() => {
                setOpen(false);
                toast.success("Employee created");
                router.push(buildEmployeeHref(DEFAULT_EMPLOYEE_PARAMS), { scroll: false });
                router.refresh();
              }}
              onCancel={() => setOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
