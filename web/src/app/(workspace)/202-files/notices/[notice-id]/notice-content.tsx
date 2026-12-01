import type { CurrentUserDto, NteHistoryDto, NteNoticeForSubjectDto } from "@pms/shared-types";
import { notFound } from "next/navigation";

import { getCurrentUser } from "@/features/auth/services/current-user";
import { FilesNotice } from "@/features/employee-files/components/files-notice";
import { NoticeDetail, type NoticeViewer } from "@/features/employee-files/components/notice-detail";
import { NoticeDraftForm } from "@/features/employee-files/components/notice-draft-form";
import {
  cancelNotice,
  closeNotice,
  issueNotice,
  recordNoticeRead,
  respondToNotice,
  updateNoticeDraft,
} from "@/features/employee-files/services/file-actions";
import { getFileEmployees, getNotice, getNoticeHistory } from "@/features/employee-files/services/file-reader";
import { workspaceDay } from "@/utils/workspace-date";

export interface NoticeContentProps {
  params: Promise<{ "notice-id": string }>;
}

/**
 * HR acts on every notice but one about themselves. A manager reads the notices of the team. Anyone
 * answers a notice about themselves like any employee. The API decides what each one may see and do.
 */
async function viewerOf(user: CurrentUserDto | null, notice: NteNoticeForSubjectDto): Promise<NoticeViewer> {
  if (user?.role !== "ADMIN" && user?.role !== "MANAGER") return "employee";
  const listed = await getFileEmployees();
  const subject = listed.kind === "ok" ? listed.data.find((row) => row.employeeId === notice.employeeId) : undefined;
  // A notice about the account itself is read and answered like any employee, HR included.
  if (user.role === "ADMIN") return subject && subject.code === user.employeeCode ? "employee" : "hr";
  return subject ? "manager" : "employee";
}

export async function NoticeContent({ params }: NoticeContentProps) {
  const { "notice-id": noticeId } = await params;
  const [user, result] = await Promise.all([getCurrentUser(), getNotice(noticeId)]);
  if (result.kind === "not_found") notFound();
  if (result.kind !== "ok") return <FilesNotice kind={result.kind} />;

  const notice = result.data;
  const viewer = await viewerOf(user, notice);
  const history: NteHistoryDto[] = [];
  if (viewer === "hr") {
    const events = await getNoticeHistory(noticeId);
    if (events.kind === "ok") history.push(...events.data);
  }
  const today = workspaceDay(new Date());

  return (
    <div className="grid min-w-0 gap-pms-section">
      <NoticeDetail
        notice={notice}
        viewer={viewer}
        today={today}
        history={history}
        onIssue={issueNotice.bind(null, noticeId)}
        onClose={closeNotice.bind(null, noticeId)}
        onCancel={cancelNotice.bind(null, noticeId)}
        onRespond={respondToNotice.bind(null, noticeId)}
        onRead={recordNoticeRead.bind(null, noticeId)}
      />
      {viewer === "hr" && notice.status === "draft" && (
        <section className="grid gap-4" aria-labelledby="edit-draft">
          <h3 id="edit-draft" className="text-pms-section-title">
            Edit Draft
          </h3>
          <NoticeDraftForm employeeId={notice.employeeId} today={today} draft={notice} onSave={updateNoticeDraft.bind(null, noticeId)} />
        </section>
      )}
    </div>
  );
}
