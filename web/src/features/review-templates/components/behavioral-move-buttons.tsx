import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

interface BehavioralMoveButtonsProps {
  kind: "section" | "question" | "title block";
  isFirst: boolean;
  isLast: boolean;
  onMove: (by: -1 | 1) => void;
}

/** Move up and Move down for a section or a question. The first cannot go up, and the last cannot go down. */
export function BehavioralMoveButtons({ kind, isFirst, isLast, onMove }: BehavioralMoveButtonsProps) {
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="min-h-pms-touch min-w-pms-touch"
        aria-label={`Move ${kind} up`}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="min-h-pms-touch min-w-pms-touch"
        aria-label={`Move ${kind} down`}
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        <ArrowDownIcon aria-hidden="true" />
      </Button>
    </>
  );
}
