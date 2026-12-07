import { useId } from "react";

import { Card } from "@/components/ui/card";
import { BehavioralTemplateDetailsQuestion } from "@/features/review-templates/components/behavioral-template-details-question";
import type { BehavioralTemplate, Section } from "@/features/review-templates/services/behavioral-template-state";
import { countQuestions, isAnswerable } from "@/utils/question-count";

const CARD_CLASS = "min-w-0 gap-0 rounded-pms-card border border-border py-0 ring-0";

/** One section: its number, its title, and its questions, parted by rules from edge to edge. */
function SectionCard({ section, number, before }: { section: Section; number: number; before: number }) {
  const headingId = useId();
  const answerable = section.questions.filter((question) => isAnswerable(question.type));
  return (
    <Card role="region" aria-labelledby={headingId} className={CARD_CLASS}>
      <div className="flex min-w-0 items-center gap-4 border-b border-border px-4 py-5 sm:px-6 sm:py-6">
        <span aria-hidden="true" className="text-pms-section-title font-normal tabular-nums">
          {String(number).padStart(2, "0")}
        </span>
        <div className="grid min-w-0 gap-1">
          <h2 id={headingId} className="text-pms-section-title wrap-break-word">
            {section.name.trim() || `Section ${number}`}
          </h2>
          <p className="text-pms-label text-(color:--pms-subtitle)">{countQuestions(answerable.length)}</p>
        </div>
      </div>
      <ol className="grid min-w-0 divide-y divide-border">
        {section.questions.map((question, position) => (
          <BehavioralTemplateDetailsQuestion
            key={question.id}
            question={question}
            number={before + section.questions.slice(0, position + 1).filter((item) => isAnswerable(item.type)).length}
          />
        ))}
      </ol>
    </Card>
  );
}

interface BehavioralTemplateDetailsBodyProps {
  template: BehavioralTemplate;
  /** The question numbers go on from section to section. Without it each section starts at one. */
  isNumberedThrough?: boolean;
}

/** What the template holds, to read: its name and description, then one card for each section. */
export function BehavioralTemplateDetailsBody({ template, isNumberedThrough = false }: BehavioralTemplateDetailsBodyProps) {
  const questionsBefore = (index: number) =>
    isNumberedThrough
      ? template.sections.slice(0, index).flatMap((section) => section.questions).filter((question) => isAnswerable(question.type)).length
      : 0;
  const nameId = useId();
  return (
    <div className="grid min-w-0 gap-5">
      <Card role="region" aria-labelledby={nameId} className={CARD_CLASS}>
        <div className="grid min-w-0 gap-3 px-4 py-5 sm:px-6 sm:py-7">
          <h2 id={nameId} className="text-pms-section-title wrap-break-word">
            {template.name.trim() || "Untitled template"}
          </h2>
          {template.description.trim() && <p className="text-pms-table wrap-break-word text-(color:--pms-subtitle)">{template.description}</p>}
        </div>
      </Card>
      {template.sections.map((section, index) => (
        <SectionCard key={section.id} section={section} number={index + 1} before={questionsBefore(index)} />
      ))}
    </div>
  );
}
