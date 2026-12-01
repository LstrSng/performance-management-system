import { getCurrentUser } from "@/features/auth/services/current-user";
import { NoticeTable } from "@/features/employee-files/components/file-tables";
import { FilesNotice } from "@/features/employee-files/components/files-notice";
import { FilesTabs } from "@/features/employee-files/components/files-tabs";
import { getFileEmployees, getJournalEntries, getNotices } from "@/features/employee-files/services/file-reader";

/**
 * The body of 202 Files. An employee reads their own issued notices only; HR and managers get the
 * Journal Entries and NTE Files tabs. The API decides what each one reads.
 */
export async function FilesContent() {
  const user = await getCurrentUser();
  if (user?.role === "USER") {
    const notices = await getNotices();
    if (notices.kind !== "ok") return <FilesNotice kind={notices.kind} />;
    return (
      <section className="grid min-w-0 gap-4" aria-labelledby="my-notices">
        <h2 id="my-notices" className="text-pms-section-title">
          My Notices
        </h2>
        <NoticeTable caption="My notices to explain" rows={notices.data} />
      </section>
    );
  }

  const [employees, entries] = await Promise.all([getFileEmployees(), getJournalEntries()]);
  if (employees.kind !== "ok") return <FilesNotice kind={employees.kind} />;
  if (entries.kind !== "ok") return <FilesNotice kind={entries.kind} />;
  return <FilesTabs employees={employees.data} entries={entries.data} />;
}
