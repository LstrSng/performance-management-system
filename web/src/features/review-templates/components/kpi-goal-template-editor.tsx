"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";

import {
  ErrorSummary,
  type ErrorSummaryItem,
} from "@/components/molecules/error-summary";
import { FormPageTemplate } from "@/components/templates/form-page-template";
import { UnsavedChangesDialog } from "@/components/molecules/unsaved-changes-dialog";
import { KpiBasicInformation } from "@/features/review-templates/components/kpi-basic-information";
import { KpiIndicatorList } from "@/features/review-templates/components/kpi-indicator-list";
import { TemplateEditorActions } from "@/features/review-templates/components/template-editor-actions";
import {
  newIndicator,
  type Indicator,
  type KpiGoalTemplate,
  type SaveIntent,
} from "@/features/review-templates/services/kpi-goal-template-model";
import { kpiTemplateErrors } from "@/features/review-templates/services/kpi-template-errors";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes-warning";

interface KpiGoalTemplateEditorProps {
  initialTemplate?: KpiGoalTemplate;
  /**
   * The state of the template being edited. A published template shows Update
   * Template, and its saved indicators keep their measurement unit and
   * achievement direction. Left out, the template is new.
   */
  status?: "draft" | "published";
  /** The details page: the same layout, read-only, with these header actions. */
  readOnly?: boolean;
  headerActions?: ReactNode;
  /** The state and version of a saved template, beside the back link. */
  statusLine?: ReactNode;
  positions: readonly { value: string; label: string }[];
  /** Where the back link goes: the list. */
  backHref: string;
  onSave: (template: KpiGoalTemplate, intent: SaveIntent) => void;
  /** An error from saving, shown in the summary at the top. */
  submitError?: string;
  /** Called when the user edits, so the caller can clear its save error. */
  onEdit?: () => void;
  isPending?: boolean;
}

const FORM_ID = "kpi-goal-template-form";

/**
 * The KPI Goal Template builder, as the legacy one: a back link, a header with
 * Preview, Save as Draft and Publish Template, a Basic Information panel, and
 * one panel per indicator. Preview shows the same form read-only.
 */
export function KpiGoalTemplateEditor({
  initialTemplate,
  status,
  readOnly = false,
  headerActions,
  statusLine,
  positions,
  backHref,
  onSave,
  submitError = "",
  onEdit,
  isPending = false,
}: KpiGoalTemplateEditorProps) {
  const router = useRouter();
  // The template the page opened with, kept so the page can start over from it.
  const [startingTemplate] = useState<KpiGoalTemplate>(
    () =>
      initialTemplate ?? {
        name: "",
        position: "",
        description: "",
        indicators: [newIndicator("indicator-1")],
      },
  );
  const [template, setTemplate] = useState<KpiGoalTemplate>(startingTemplate);
  const [validationIntent, setValidationIntent] = useState<SaveIntent | null>(
    null,
  );
  const [isPreviewing, setIsPreviewing] = useState(false);
  const isPreview = readOnly || isPreviewing;
  const setIsPreview = setIsPreviewing;
  const isPublished = status === "published";
  // The indicators a published template already has: their unit and direction are fixed.
  const [lockedIds] = useState(
    () =>
      new Set(
        isPublished
          ? (initialTemplate?.indicators ?? []).map((item) => item.id)
          : [],
      ),
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  // Ids are counted, not random, so the server and the browser render the same ones.
  const nextIndicator = useRef(template.indicators.length + 1);
  useUnsavedChangesWarning(isDirty);

  // Next keeps the state of a page you leave, and shows it again when you return.
  // Start again from the saved template (or a blank one) whenever the user leaves.
  const startOver = useCallback(() => {
    setTemplate(startingTemplate);
    nextIndicator.current = startingTemplate.indicators.length + 1;
    setValidationIntent(null);
    setIsPreviewing(false);
    setIsDirty(false);
    setIsLeaving(false);
  }, [startingTemplate]);
  useEffect(() => startOver, [startOver]);

  // Stable between renders, so the summary takes focus once per error, not per keystroke.
  const errors = useMemo<ErrorSummaryItem[]>(
    () => [
      ...(submitError ? [{ fieldId: FORM_ID, message: submitError }] : []),
    ],
    [submitError],
  );

  function update(changes: Partial<KpiGoalTemplate>) {
    setTemplate({ ...template, ...changes });
    setIsDirty(true);
    onEdit?.();
  }

  function updateIndicator(id: string, changes: Partial<Indicator>) {
    update({
      indicators: template.indicators.map((item) =>
        item.id === id ? { ...item, ...changes } : item,
      ),
    });
  }

  const messages =
    validationIntent && !isPreview
      ? kpiTemplateErrors({ template, positions, lockedIds, intent: validationIntent })
      : {};

  function save(intent: SaveIntent) {
    setValidationIntent(intent);
    const [first] = Object.keys(kpiTemplateErrors({ template, positions, lockedIds, intent }));
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    onSave({ ...template, name: template.name.trim() }, intent);
  }

  function addIndicator() {
    const id = `indicator-${nextIndicator.current++}`;
    update({ indicators: [...template.indicators, newIndicator(id)] });
  }

  function removeIndicator(id: string) {
    update({ indicators: template.indicators.filter((item) => item.id !== id) });
  }

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-pms-form gap-2 pt-4">
      <div className="mx-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          href={backHref}
          className="inline-flex min-h-pms-touch w-fit items-center gap-1 rounded-pms-control text-pms-label text-muted-foreground hover:underline"
          onClick={(event) => {
            if (!isDirty) return;
            event.preventDefault();
            setIsLeaving(true);
          }}
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          {status && !readOnly
            ? "Back to Template Details"
            : "Back to KPI Goal Templates"}
        </Link>
        {statusLine}
      </div>
      <FormPageTemplate
        title={
          readOnly
            ? "KPI Goal Template Details"
            : isPreview
              ? "KPI Goal Template Preview"
              : status
                ? "Edit KPI Goal Template"
                : "KPI Goal Template Builder"
        }
        description={
          readOnly
            ? "Configure measurable performance outcomes and explicit scoring criteria."
            : isPreview
              ? "Preview the quantitative assessment indicators."
              : "Choose the position this template applies to and define how performance is measured."
        }
        actions={
          readOnly ? (
            headerActions
          ) : (
            <TemplateEditorActions
              isPreview={isPreview}
              isPublished={isPublished}
              isPending={isPending}
              onPreview={setIsPreview}
              onSave={save}
            />
          )
        }
        summary={<ErrorSummary errors={errors} />}
      >
        <form
          id={FORM_ID}
          noValidate
          className="grid min-w-0 gap-pms-section"
          onSubmit={(event) => event.preventDefault()}
        >
          <KpiBasicInformation
            template={template}
            positions={positions}
            isPreview={isPreview}
            messages={messages}
            onChange={update}
          />
          <KpiIndicatorList
            template={template}
            isPreview={isPreview}
            lockedIds={lockedIds}
            messages={messages}
            onChange={updateIndicator}
            onRemove={removeIndicator}
            onAdd={addIndicator}
          />
        </form>
      </FormPageTemplate>
      <UnsavedChangesDialog
        open={isLeaving}
        onStay={() => setIsLeaving(false)}
        onLeave={() => {
          startOver();
          router.push(backHref);
        }}
      />
    </div>
  );
}
