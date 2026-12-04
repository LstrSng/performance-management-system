"use client";

import type {
  CancelNteRequestDto,
  CloseNteRequestDto,
  NteHistoryDto,
  NteNoticeForSubjectDto,
  RespondToNteRequestDto,
} from "@pms/shared-types";
import { useEffect, useState, useTransition } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { ConfirmationDialog } from "@/components/molecules/confirmation-dialog";
import { DefinitionGrid } from "@/components/molecules/definition-grid";
import { FormField } from "@/components/molecules/form-field";
import { ReasonDialog } from "@/components/molecules/reason-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NTE_STATUS_LABELS, NTE_STATUS_TONES } from "@/constants/domain-labels";
import type { FormActionResult } from "@/types/form-action";
import { formatWorkspaceDate, formatWorkspaceDateTime } from "@/utils/workspace-date";

/** Who reads the notice. The API decides what each one may do; the screen only offers it. */
export type NoticeViewer = "hr" | "manager" | "employee";

export interface NoticeDetailProps {
  notice: NteNoticeForSubjectDto;
  viewer: NoticeViewer;
  /** Today in Manila, "YYYY-MM-DD": the close before the deadline day passes needs a reason. */
  today: string;
  history: readonly NteHistoryDto[];
  onIssue: () => Promise<FormActionResult>;
  onClose: (input: CloseNteRequestDto) => Promise<FormActionResult>;
  onCancel: (input: CancelNteRequestDto) => Promise<FormActionResult>;
  onRespond: (input: RespondToNteRequestDto) => Promise<FormActionResult>;
  onRead: () => Promise<FormActionResult>;
}

type OpenDialog = "issue" | "close" | "close_early" | "cancel" | "respond" | null;

const day = (value: string | null) => (value ? formatWorkspaceDate(`${value}T00:00:00+08:00`) : "Not set");

/** The actions of HR, by status (PRD 11.3). */
function hrActions(status: NteNoticeForSubjectDto["status"]) {
  return {
    canIssue: status === "draft",
    canClose: status === "issued" || status === "responded",
    canCancel: status === "draft" || status === "issued",
  };
}

/** One notice to explain: its content, its explanation, and what the viewer may do next. */
export function NoticeDetail({ notice, viewer, today, history, onIssue, onClose, onCancel, onRespond, onRead }: NoticeDetailProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [message, setMessage] = useState("");
  const [explanation, setExplanation] = useState("");
  const [explanationError, setExplanationError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isOwnOpen = viewer === "employee" && notice.status === "issued";
  const actions = viewer === "hr" ? hrActions(notice.status) : { canIssue: false, canClose: false, canCancel: false };
  // Before the deadline day has passed, a close is an exception with its own reason (Doc-006).
  const isEarly = notice.status === "issued" && notice.explanationDeadline >= today;

  useEffect(() => {
    // The first opening by the employee is a read receipt (Doc-004). The API keeps only the first.
    if (viewer === "employee") void onRead();
  }, [viewer, onRead]);

  function run(action: () => Promise<FormActionResult>) {
    setDialog(null);
    setMessage("");
    startTransition(async () => {
      const result = await action();
      if (result.message) setMessage(result.message);
    });
  }

  function askToRespond() {
    if (explanation.trim() === "") {
      setExplanationError("Write your explanation.");
      return;
    }
    setExplanationError(undefined);
    setDialog("respond");
  }

  return (
    <article className="grid min-w-0 gap-pms-section">
      <header className="grid gap-2">
        <h2 className="text-pms-section-title text-balance">{notice.subject}</h2>
        <div>
          <StatusBadge label={NTE_STATUS_LABELS[notice.status]} tone={NTE_STATUS_TONES[notice.status]} />
        </div>
      </header>

      {message && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <section className="grid gap-4 rounded-pms-card border border-border bg-card p-4" aria-label="Notice">
        <DefinitionGrid
          items={[
            { label: "Category", value: notice.category },
            { label: "Explanation Deadline", value: day(notice.explanationDeadline) },
            { label: "Incident Date", value: day(notice.incidentDate) },
            { label: "Incident Reference", value: notice.incidentReference },
            { label: "Issued On", value: formatWorkspaceDateTime(notice.issuedAt) },
            { label: "Closed On", value: formatWorkspaceDateTime(notice.closedAt) },
          ]}
        />
        <p className="max-w-pms-copy text-pms-body whitespace-pre-line">{notice.body}</p>
      </section>

      {notice.explanationText !== null && (
        <section className="grid gap-2" aria-label="Explanation">
          <h3 className="text-pms-section-title">Explanation</h3>
          <p className="max-w-pms-copy text-pms-body whitespace-pre-line">{notice.explanationText}</p>
          <p className="text-pms-label text-muted-foreground">Submitted {formatWorkspaceDateTime(notice.explanationSubmittedAt)}</p>
        </section>
      )}

      {notice.earlyCloseReason && (
        <section className="grid gap-2" aria-label="Early closure">
          <h3 className="text-pms-section-title">Early Closure Reason</h3>
          <p className="max-w-pms-copy text-pms-body">{notice.earlyCloseReason}</p>
        </section>
      )}

      {isOwnOpen && (
        <section className="grid max-w-pms-copy gap-4" aria-label="Your explanation">
          <FormField label="Your explanation" required error={explanationError}>
            {(control) => (
              <Textarea {...control} rows={6} value={explanation} onChange={(event) => setExplanation(event.currentTarget.value)} />
            )}
          </FormField>
          <p className="text-pms-label text-muted-foreground">You can send one explanation. It cannot be changed after you send it.</p>
          <div>
            <Button type="button" className="min-h-pms-touch" disabled={isPending} onClick={askToRespond}>
              Submit Explanation
            </Button>
          </div>
        </section>
      )}

      {(actions.canIssue || actions.canClose || actions.canCancel) && (
        <div className="flex flex-wrap gap-2">
          {actions.canIssue && (
            <Button type="button" className="min-h-pms-touch" disabled={isPending} onClick={() => setDialog("issue")}>
              Issue Notice
            </Button>
          )}
          {actions.canClose && (
            <Button type="button" className="min-h-pms-touch" disabled={isPending} onClick={() => setDialog(isEarly ? "close_early" : "close")}>
              Close Notice
            </Button>
          )}
          {actions.canCancel && (
            <Button type="button" variant="outline" className="min-h-pms-touch" disabled={isPending} onClick={() => setDialog("cancel")}>
              Cancel Notice
            </Button>
          )}
        </div>
      )}

      {viewer === "hr" && history.length > 0 && (
        <section className="grid gap-2" aria-label="History">
          <h3 className="text-pms-section-title">History</h3>
          <ol className="grid gap-1 text-pms-table">
            {history.map((event) => (
              <li key={event.eventId}>
                {formatWorkspaceDateTime(event.occurredAt)}: {event.action.replace("_", " ")}
                {event.reason ? ` (${event.reason})` : ""}
              </li>
            ))}
          </ol>
        </section>
      )}

      <ConfirmationDialog
        open={dialog === "issue"}
        title="Issue this notice?"
        description="The employee will be notified, and you can't edit the notice anymore. This can't be undone."
        confirmLabel="Issue"
        onClose={() => setDialog(null)}
        onConfirm={() => run(onIssue)}
      />
      <ConfirmationDialog
        open={dialog === "close"}
        title="Close this notice?"
        description="You won't be able to make changes after closing it."
        confirmLabel="Close Notice"
        onClose={() => setDialog(null)}
        onConfirm={() => run(() => onClose({}))}
      />
      <ReasonDialog
        open={dialog === "close_early"}
        title="Close this notice early?"
        description="The employee hasn't sent an explanation, and the deadline hasn't passed. Your reason will be kept on record."
        reasonLabel="Reason for early closure"
        confirmLabel="Close Early"
        onClose={() => setDialog(null)}
        onConfirm={(reason) => run(() => onClose({ earlyCloseReason: reason }))}
      />
      <ReasonDialog
        open={dialog === "cancel"}
        title="Cancel this notice?"
        description="The employee and the manager will no longer see it. Your reason will be kept on record."
        reasonLabel="Reason for cancellation"
        confirmLabel="Cancel Notice"
        cancelLabel="Go Back"
        onClose={() => setDialog(null)}
        onConfirm={(reason) => run(() => onCancel({ cancelReason: reason }))}
      />
      <ConfirmationDialog
        open={dialog === "respond"}
        title="Send your explanation?"
        description="You can only send it once, and you can't change it afterwards."
        confirmLabel="Submit"
        onClose={() => setDialog(null)}
        onConfirm={() => run(() => onRespond({ explanationText: explanation.trim() }))}
      />
    </article>
  );
}
