import type { ReviewQuestionDto, ReviewSectionDto } from "@pms/shared-types";

import { QuestionChip } from "@/components/molecules/question-chip";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ReviewAnswerText, ReviewQuestionField } from "@/features/evaluations/components/review-question-field";
import { countQuestions, isAnswerable } from "@/utils/question-count";

type ById = Readonly<Record<string, string>>;

interface ReviewSectionsProps {
  sections: readonly ReviewSectionDto[];
  /** The open section, or null when every one is closed. */
  openSectionId: string | null;
  onOpenChange: (sectionId: string | null) => void;
  /** The answers, by question id. */
  values: ById;
  /** The problems, by question id. */
  errors: ById;
  /** Left out for a review that cannot be changed: its answers show as words. */
  onChange?: (questionId: string, value: string) => void;
}

/** The sections of a review as an accordion: one is open at a time. */
export function ReviewSections({ sections, openSectionId, onOpenChange, values, errors, onChange }: ReviewSectionsProps) {
  const control = (question: ReviewQuestionDto) => {
    const value = values[question.questionId] ?? "";
    if (!onChange) return <ReviewAnswerText question={question} value={value} />;
    return (
      <ReviewQuestionField
        question={question}
        value={value}
        error={errors[question.questionId]}
        onChange={(next) => onChange(question.questionId, next)}
      />
    );
  };

  return (
    <Accordion
      className="gap-4"
      value={openSectionId ? [openSectionId] : []}
      onValueChange={(open) => onOpenChange((open[0] as string | undefined) ?? null)}
    >
      {sections.map((section, index) => {
        const problems = section.questions.filter((question) => errors[question.questionId]).length;
        return (
          <AccordionItem
            key={section.sectionId}
            value={section.sectionId}
            className="min-w-0 rounded-pms-control border border-border not-last:border-b"
          >
            <AccordionTrigger className="min-h-pms-touch items-center gap-4 px-4 py-3 hover:no-underline sm:px-5">
              <span aria-hidden="true" className="text-pms-card-title font-normal tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="text-pms-table font-semibold wrap-break-word">{section.title}</span>
                <span className="text-pms-label font-normal text-(color:--pms-subtitle)">{countQuestions(section.questions.filter((question) => isAnswerable(question.questionType)).length)}</span>
              </span>
              {problems > 0 && <span className="text-pms-label text-destructive">{`${problems} to fix`}</span>}
            </AccordionTrigger>
            {/* The panel spaces its paragraphs apart: the questions keep their own spacing. */}
            <AccordionContent className="pb-0 [&_p:not(:last-child)]:mb-0">
              {/* The rules between the questions run from edge to edge, as in the design. */}
              <ol className="grid min-w-0 divide-y divide-border border-t border-border">
                {section.questions.map((question, position) =>
                  isAnswerable(question.questionType) ? (
                    <li
                      key={question.questionId}
                      className="@container grid min-w-0 gap-3 p-4 sm:p-5 [&_[data-slot=field-label]]:text-pms-table [&_[data-slot=field-label]]:font-semibold"
                    >
                      <QuestionChip number={section.questions.slice(0, position + 1).filter((item) => isAnswerable(item.questionType)).length} />
                      {control(question)}
                    </li>
                  ) : (
                    // A title block is words to read: no number and no answer.
                    <li key={question.questionId} className="grid min-w-0 gap-2 p-4 sm:p-5">
                      <h3 className="text-pms-table font-semibold wrap-break-word">{question.prompt}</h3>
                      {question.description && <p className="text-pms-label whitespace-pre-line text-(color:--pms-subtitle)">{question.description}</p>}
                    </li>
                  ),
                )}
              </ol>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
