import { PlusIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Question } from "@/features/review-templates/services/behavioral-template-state";

interface BehavioralChoiceInputsProps {
  question: Question;
  /** What is wrong with the options, when the last save found it. */
  error?: string;
  onChange: (changes: Partial<Question>) => void;
}

/** One box for each option of a question that lists them. A square marks a multi select. */
export function BehavioralChoiceInputs({ question, error, onChange }: BehavioralChoiceInputsProps) {
  const marker = question.type === "multi_select" ? "rounded-pms-tag" : "rounded-full";
  const errorId = `choice-${question.id}-error`;
  const words = question.choices.map((choice) => choice.trim().toLowerCase());
  // The boxes at fault: an empty one, or a word that another box has too.
  const isWrong = (at: number) => Boolean(error) && (words[at] === "" || words.indexOf(words[at]!) !== words.lastIndexOf(words[at]!));
  return (
    <div className="grid gap-2">
      {question.choices.map((choice, choiceIndex) => (
        <div key={choiceIndex} className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-3 shrink-0 border border-muted-foreground ${marker}`} />
          <Input
            id={`choice-${question.id}-${choiceIndex}`}
            aria-label={`Option ${choiceIndex + 1}`}
            placeholder={`Option ${choiceIndex + 1}`}
            maxLength={200}
            value={choice}
            aria-invalid={isWrong(choiceIndex)}
            aria-describedby={isWrong(choiceIndex) ? errorId : undefined}
            className="min-h-pms-touch max-w-xs rounded-pms-control"
            onChange={(event) =>
              onChange({ choices: question.choices.map((item, at) => (at === choiceIndex ? event.currentTarget.value : item)) })
            }
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-h-pms-touch min-w-pms-touch"
            aria-label={`Remove option ${choiceIndex + 1}`}
            onClick={() => onChange({ choices: question.choices.filter((_, at) => at !== choiceIndex) })}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ))}
      {error && <FieldError id={errorId}>{error}</FieldError>}
      <Button
        type="button"
        variant="ghost"
        className="min-h-pms-touch justify-self-start text-primary"
        onClick={() => onChange({ choices: [...question.choices, ""] })}
      >
        <PlusIcon aria-hidden="true" data-icon="inline-start" />
        Add answer option
      </Button>
    </div>
  );
}
