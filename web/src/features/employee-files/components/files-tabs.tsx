"use client";

import type { JournalEntryDto, NteEmployeeSummaryDto } from "@pms/shared-types";
import { useState } from "react";

import { ListingTabs } from "@/components/molecules/listing-tabs";
import { JournalTable, MasterlistTable, nameOf } from "@/features/employee-files/components/file-tables";

type Tab = "journal" | "nte";

interface FilesTabsProps {
  employees: readonly NteEmployeeSummaryDto[];
  entries: readonly JournalEntryDto[];
}

/** The two tabs of 202 Files for HR and managers (Doc-001). */
export function FilesTabs({ employees, entries }: FilesTabsProps) {
  const [tab, setTab] = useState<Tab>("journal");
  const names = new Map(employees.map((person) => [person.employeeId, nameOf(person)]));
  return (
    <div className="grid min-w-0 gap-4">
      <ListingTabs
        label="202 Files"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "journal", label: "Journal Entries", count: entries.length },
          { value: "nte", label: "NTE Files", count: employees.length },
        ]}
      />
      {tab === "journal" ? <JournalTable rows={entries} names={names} /> : <MasterlistTable rows={employees} />}
    </div>
  );
}
