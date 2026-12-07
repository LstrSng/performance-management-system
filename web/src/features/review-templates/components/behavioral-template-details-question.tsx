import { ChevronDownIcon } from "lucide-react";

import { RequiredMark } from "@/components/atoms/required-mark";
import { QuestionChip } from "@/components/molecules/question-chip";
import { NOT_OBSERVED_LABEL, RATING_LABELS } from "@/constants/domain-labels";
import { choiceList } from "@/features/review-templates/services/behavioral-template-errors";
import type { Question } from "@/features/review-templates/services/behavioral-template-state";

const RATINGS = [1, 2, 3, 4, 5] as const;
const TILE_CLASS = "grid min-h-16 content-center justify-items-center rounded-pms-control border border-border bg-card px-2 py-2 text-center";
const BOX_CLASS = "rounded-pms-control border border-border bg-card";

/** The options of a question, each with the shape of its mark. A dropdown has none. */
function OptionList({ label, marker, choices }: { label: string; marker?: string; choices: readonly string[] }) {
  return (
    <ul aria-label={label} className="grid gap-2">
      {choiceList(choices).map((choice, position) => (
        // A draft may repeat an option, so the place keeps the rows apart.
        <li key={position} className={`flex items-center gap-3 px-4 py-3 text-pms-table ${BOX_CLASS}`}>
          {marker && <span aria-hidden="true" className={`size-4 shrink-0 border border-muted-foreground ${marker}`} />}
          <span className="min-w-0 wrap-break-word">{choice}</span>
        </li>
      ))}
    </ul>
  );
}

/** The shape of the answer, to look at: nothing here can be answered or focused. */
function AnswerShape({ question }: { question: Question }) {
  switch (question.type) {
    case "rating_scale":
      return (
        // One row of equal tiles where the question has room for six, as on the review page.
        <ul aria-label="Rating scale" className="grid grid-cols-2 gap-2 @sm:grid-cols-3 @lg:auto-cols-fr @lg:grid-flow-col @lg:grid-cols-none">
          {RATINGS.map((rating) => (
            <li key={rating} className={TILE_CLASS}>
              <span className="text-pms-card-title tabular-nums">{rating}</span>
              <span className="text-pms-label text-(color:--pms-subtitle)">{RATING_LABELS[rating]}</span>
            </li>
          ))}
          {question.notObserved && (
            <li className={TILE_CLASS}>
              <span className="text-pms-label font-semibold">{NOT_OBSERVED_LABEL}</span>
            </li>
          )}
        </ul>
      );
    case "multiple_choice":
      return <OptionList label="Options" marker="rounded-full" choices={question.choices} />;
    case "multi_select":
      return <OptionList label="Options, choose any" marker="rounded-pms-tag" choices={question.choices} />;
    case "dropdown":
      return (
        <div className="grid gap-2">
          <p className={`flex items-center justify-between gap-2 px-4 py-3 text-pms-table text-muted-foreground ${BOX_CLASS}`}>
            Choose from a list
            <ChevronDownIcon aria-hidden="true" className="size-4" />
          </p>
          <OptionList label="Options in the list" choices={question.choices} />
        </div>
      );
    case "title_description":
      return null;
    case "short_answer":
    case "paragraph":
      return (
        <div className={`${question.type === "short_answer" ? "h-11" : "h-24"} ${BOX_CLASS}`}>
          <span className="sr-only">{question.type === "short_answer" ? "Short answer" : "Paragraph answer"}</span>
        </div>
      );
  }
}

interface BehavioralTemplateDetailsQuestionProps {
  question: Question;
  /** Its place in the section, from one. */
  number: number;
}

/** One question of the details page: its number, its words, and the shape of its answer. */
export function BehavioralTemplateDetailsQuestion({ question, number }: BehavioralTemplateDetailsQuestionProps) {
  const description = question.description.trim() && (
    <p className="text-pms-label wrap-break-word whitespace-pre-line text-(color:--pms-subtitle)">{question.description}</p>
  );

  // A title block is words to read: no number, no mark, and no answer.
  if (question.type === "title_description") {
    return (
      <li className="grid min-w-0 gap-2 p-4 sm:p-6">
        <h3 className="text-pms-table font-semibold wrap-break-word">{question.title.trim() || "Untitled block"}</h3>
        {description}
      </li>
    );
  }

  return (
    <li className="@container grid min-w-0 gap-4 p-4 sm:p-6">
      <QuestionChip number={number} />
      <p className="text-pms-table font-semibold wrap-break-word">
        <span>{question.title.trim() || "Untitled question"}</span>
        {question.required && (
          <>
            <RequiredMark />
            <span className="sr-only">(required)</span>
          </>
        )}
      </p>
      {description}
      <AnswerShape question={question} />
    </li>
  );
}
