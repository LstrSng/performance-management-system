import type { ReactNode } from "react";
import { CopyIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BehavioralMoveButtons } from "@/features/review-templates/components/behavioral-move-buttons";

/**
 * Red words on a light red, as in the design, with the destructive variant for its focus ring. The
 * alert pair keeps its contrast in both themes.
 */
export const DELETE_BUTTON_CLASS =
  "border-(color:--pms-review-alert-accent)/30 bg-(--pms-review-alert-surface) text-(color:--pms-review-alert-ink) hover:bg-(--pms-review-alert-surface) hover:brightness-95 dark:bg-(--pms-review-alert-surface) dark:hover:bg-(--pms-review-alert-surface)";

export interface BehavioralCardActions {
  isFirst: boolean;
  isLast: boolean;
  onMove: (by: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** The handle that drags the card, before its name. */
  grip?: ReactNode;
}

interface BehavioralCardHeaderProps extends BehavioralCardActions {
  kind: "question" | "title block";
  /** What the buttons call the card: "question 2", "title block". */
  name: string;
  /** What the card is, beside the grip. */
  children: ReactNode;
}

/** The top of a card of a builder: its grip and name, then Move, Duplicate, and Delete. */
export function BehavioralCardHeader({ kind, name, children, grip, isFirst, isLast, onMove, onDuplicate, onDelete }: BehavioralCardHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
      <div className="flex items-center gap-3">
        {grip}
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <BehavioralMoveButtons kind={kind} isFirst={isFirst} isLast={isLast} onMove={onMove} />
        <Button type="button" variant="outline" className="min-h-pms-touch" aria-label={`Duplicate ${name}`} onClick={onDuplicate}>
          <CopyIcon aria-hidden="true" data-icon="inline-start" />
          Duplicate
        </Button>
        <Button type="button" variant="destructive" className={`min-h-pms-touch ${DELETE_BUTTON_CLASS}`} aria-label={`Delete ${name}`} onClick={onDelete}>
          <Trash2Icon aria-hidden="true" data-icon="inline-start" />
          Delete
        </Button>
      </div>
    </div>
  );
}
