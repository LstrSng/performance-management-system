"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeftIcon, PlusIcon } from "lucide-react";

import { ErrorSummary, type ErrorSummaryItem } from "@/components/molecules/error-summary";
import { UnsavedChangesDialog } from "@/components/molecules/unsaved-changes-dialog";
import { FormPageTemplate } from "@/components/templates/form-page-template";
import { Button } from "@/components/ui/button";
import { BehavioralSectionEditor } from "@/features/review-templates/components/behavioral-section-editor";
import { BehavioralTemplateInformation } from "@/features/review-templates/components/behavioral-template-information";
import { BehavioralTemplatePreview } from "@/features/review-templates/components/behavioral-template-preview";
import { TemplateEditorActions } from "@/features/review-templates/components/template-editor-actions";
import { NAME_ID, findErrors } from "@/features/review-templates/services/behavioral-template-errors";
import {
  moveItem,
  newBehavioralTemplate,
  newSection,
  type BehavioralTemplate,
  type Section,
} from "@/features/review-templates/services/behavioral-template-state";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes-warning";

interface BehavioralTemplateEditorProps {
  backHref: string;
  initialTemplate?: BehavioralTemplate;
  onSave: (template: BehavioralTemplate, intent: "draft" | "publish" | "update") => void;
  /** A failure that the server reports after a save, shown in the error summary. */
  submitError?: string;
  /** Called when the user edits the template, so the caller can clear its message. */
  onEdit?: () => void;
  isPending?: boolean;
  /** "edit" opens an existing template: the back link goes to its details page. */
  mode?: "create" | "edit";
  /** A published template offers Update Template, which publishes its next version, and no draft buttons. */
  status?: "draft" | "published";
  /** The details page: the form as text, with no input, and the actions of `headerActions`. */
  readOnly?: boolean;
  headerActions?: ReactNode;
  /** Next to the back link: the status and the version on the details page. */
  statusLine?: ReactNode;
}

const SUBMIT_ERROR_ID = "behavioral-template-form";

export function BehavioralTemplateEditor({
  backHref,
  initialTemplate,
  onSave,
  submitError = "",
  onEdit,
  isPending = false,
  mode = "create",
  status = "draft",
  readOnly = false,
  headerActions,
  statusLine,
}: BehavioralTemplateEditorProps) {
  const router = useRouter();
  // The template the page opened with, kept so the page can start over from it.
  const [startingTemplate] = useState<BehavioralTemplate>(
    () => initialTemplate ?? newBehavioralTemplate(),
  );
  const [template, setTemplate] = useState<BehavioralTemplate>(startingTemplate);
  const [formErrors, setFormErrors] = useState<ErrorSummaryItem[]>([]);
  const [isPreviewing, setIsPreview] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const isPreview = readOnly || isPreviewing;
  useUnsavedChangesWarning(isDirty);

  // Next keeps the state of a page you leave, and shows it again when you return.
  // Start again from the saved template (or a blank one) whenever the user leaves.
  const startOver = useCallback(() => {
    setTemplate(startingTemplate);
    setFormErrors([]);
    setIsPreview(false);
    setIsDirty(false);
    setIsLeaving(false);
  }, [startingTemplate]);
  useEffect(() => startOver, [startOver]);

  // Stable between renders, so the summary takes focus once per error, not per keystroke.
  const errors = useMemo<ErrorSummaryItem[]>(
    () => [
      ...formErrors,
      ...(submitError ? [{ fieldId: SUBMIT_ERROR_ID, message: submitError }] : []),
    ],
    [formErrors, submitError],
  );

  function update(changes: Partial<BehavioralTemplate>) {
    setTemplate({ ...template, ...changes });
    setIsDirty(true);
    setFormErrors([]);
    onEdit?.();
  }

  function updateSection(id: string, changes: Partial<Section>) {
    update({
      sections: template.sections.map((section) =>
        section.id === id ? { ...section, ...changes } : section,
      ),
    });
  }

  const isPublished = status === "published";

  function save(intent: "draft" | "publish" | "update") {
    const found = findErrors(template);
    setFormErrors(found);
    if (!found.length) onSave(template, intent);
  }

  const nameError = formErrors.find(
    (error) => error.fieldId === NAME_ID && error.message === "Enter a template name.",
  );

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
          {mode === "edit" ? "Back to Template Details" : "Back to Behavioral Assessment Templates"}
        </Link>
        {statusLine}
      </div>
      <FormPageTemplate
        title={
          readOnly
            ? "Behavioral Assessment Template Details"
            : isPreview
              ? "Behavioral Assessment Template Preview"
              : mode === "edit"
                ? "Edit Behavioral Assessment Template"
                : "Behavioral Assessment Template Builder"
        }
        description={
          readOnly
            ? "The sections and questions that evaluators answer."
            : isPreview
              ? "Preview how the questionnaire appears to respondents."
              : mode === "edit"
                ? isPublished
                  ? "Change the template. The update publishes the next version."
                  : "Change the draft, then save it or publish it."
                : "Build a reusable form with clear questions and consistent rating labels."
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
          id={SUBMIT_ERROR_ID}
          noValidate
          className="grid min-w-0 gap-pms-section"
          onSubmit={(event) => event.preventDefault()}
        >
          {isPreview ? (
            <BehavioralTemplatePreview template={template} />
          ) : (
            <>
              <BehavioralTemplateInformation template={template} nameError={nameError} onChange={update} />

              {template.sections.map((section, sectionIndex) => (
                <BehavioralSectionEditor
                  key={section.id}
                  section={section}
                  index={sectionIndex}
                  sectionCount={template.sections.length}
                  onChange={(changes) => updateSection(section.id, changes)}
                  onMove={(by) => update({ sections: moveItem(template.sections, sectionIndex, by) })}
                  onDelete={() =>
                    update({ sections: template.sections.filter((item) => item.id !== section.id) })
                  }
                />
              ))}

              <Button
                type="button"
                variant="outline"
                className="min-h-pms-touch w-full border-dashed"
                onClick={() => update({ sections: [...template.sections, newSection()] })}
              >
                <PlusIcon aria-hidden="true" data-icon="inline-start" />
                Add Section
              </Button>
            </>
          )}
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
