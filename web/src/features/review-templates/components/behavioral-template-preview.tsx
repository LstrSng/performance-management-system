import { BehavioralScaleStrip } from "@/features/review-templates/components/behavioral-scale-strip";
import {
  BEHAVIORAL_QUESTION_TYPE_LABELS,
  BEHAVIORAL_REVIEW_TYPE_LABELS,
  BEHAVIORAL_TEMPLATE_CATEGORY_LABELS,
} from "@/constants/domain-labels";
import { choiceList } from "@/features/review-templates/services/behavioral-template-errors";
import type { BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";

/** The form as a respondent sees it. Nothing is saved from here. */
export function BehavioralTemplatePreview({ template }: { template: BehavioralTemplate }) {
  return (
    <div className="grid min-w-0 gap-4">
      <section className="grid gap-1 rounded-pms-card border border-border bg-card p-4">
        <h2 className="text-pms-section-title">{template.name.trim() || "Untitled template"}</h2>
        {template.description.trim() && <p>{template.description}</p>}
        <p className="text-pms-label text-muted-foreground">
          {BEHAVIORAL_TEMPLATE_CATEGORY_LABELS[template.category]} ·{" "}
          {BEHAVIORAL_REVIEW_TYPE_LABELS[template.reviewType]} review
        </p>
      </section>
      {template.sections.map((section, index) => (
        <section key={section.id} className="grid gap-3">
          <h3 className="text-pms-section-title">{section.name.trim() || `Section ${index + 1}`}</h3>
          {section.questions.map((question) => (
            <div key={question.id} className="grid gap-2 rounded-pms-card border border-border bg-card p-4">
              <p className="font-semibold">
                {question.title.trim() || "Untitled question"}
                {question.required && <span aria-label="required"> *</span>}
              </p>
              {question.type === "rating_scale" && (
                <>
                  <BehavioralScaleStrip />
                  {question.notObserved && (
                    <p className="text-pms-label text-muted-foreground">Not observed is allowed.</p>
                  )}
                </>
              )}
              {question.type === "multiple_choice" && (
                <ul className="list-disc pl-5">
                  {choiceList(question.choices).map((choice) => (
                    <li key={choice}>{choice}</li>
                  ))}
                </ul>
              )}
              {(question.type === "short_answer" || question.type === "paragraph") && (
                <p className="text-pms-label text-muted-foreground">{BEHAVIORAL_QUESTION_TYPE_LABELS[question.type]}</p>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
