import { notFound } from "next/navigation";

import { getCurrentUser } from "@/features/auth/services/current-user";
import { JournalTable, NoticeTable, nameOf } from "@/features/employee-files/components/file-tables";
import { FilesNotice } from "@/features/employee-files/components/files-notice";
import { JournalEntryForm } from "@/features/employee-files/components/journal-entry-form";
import { NoticeDraftForm } from "@/features/employee-files/components/notice-draft-form";
import { addJournalEntry, saveNoticeDraft } from "@/features/employee-files/services/file-actions";
import { getFileEmployees, getJournalEntries, getNotices } from "@/features/employee-files/services/file-reader";
import { workspaceDay } from "@/utils/workspace-date";

export interface EmployeeFileContentProps {
  params: Promise<{ "employee-id": string }>;
}

/**
 * The file of one employee: their notices and journal entries. HR also gets the forms. The
 * employee must be in the masterlist that the API gives the account, so a manager reads only a team member.
 */
export async function EmployeeFileContent({ params }: EmployeeFileContentProps) {
  const { "employee-id": employeeId } = await params;
  const [user, employees] = await Promise.all([getCurrentUser(), getFileEmployees()]);
  if (employees.kind !== "ok") return <FilesNotice kind={employees.kind} />;
  const person = employees.data.find((row) => row.employeeId === employeeId);
  if (!person) notFound();

  const [notices, entries] = await Promise.all([getNotices(employeeId), getJournalEntries(employeeId)]);
  if (notices.kind !== "ok") return <FilesNotice kind={notices.kind} />;
  if (entries.kind !== "ok") return <FilesNotice kind={entries.kind} />;
  // HR never writes in their own file: another HR administrator does.
  const isHr = user?.role === "ADMIN" && person.code !== user.employeeCode;
  const today = workspaceDay(new Date());

  return (
    <div className="grid min-w-0 gap-pms-section">
      <header className="grid gap-1">
        <h2 className="text-pms-section-title text-balance">{nameOf(person)}</h2>
        <p className="text-pms-label text-muted-foreground">
          {person.code} · {person.department}
        </p>
      </header>

      <section className="grid min-w-0 gap-4" aria-labelledby="nte-files">
        <h3 id="nte-files" className="text-pms-section-title">
          NTE Files
        </h3>
        <NoticeTable caption={`Notices to explain of ${nameOf(person)}`} rows={notices.data} />
        {isHr && (
          <>
            <h4 className="text-pms-label font-semibold">New Notice Draft</h4>
            <NoticeDraftForm employeeId={employeeId} today={today} onSave={saveNoticeDraft} />
          </>
        )}
      </section>

      <section className="grid min-w-0 gap-4" aria-labelledby="journal-entries">
        <h3 id="journal-entries" className="text-pms-section-title">
          Journal Entries
        </h3>
        <JournalTable rows={entries.data} />
        {isHr && (
          <>
            <h4 className="text-pms-label font-semibold">Add Journal Entry</h4>
            <JournalEntryForm employeeId={employeeId} today={today} onAdd={addJournalEntry} />
          </>
        )}
      </section>
    </div>
  );
}
