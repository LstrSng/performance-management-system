import { useId, type ReactNode } from "react";
import type { BehavioralQuestionType } from "@pms/shared-types";
import {
  AlignLeftIcon,
  CaseSensitiveIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CircleDotIcon,
  LayersIcon,
  StarIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";

const FIELDS: readonly { type: BehavioralQuestionType; label: string; icon: LucideIcon }[] = [
  { type: "short_answer", label: "Short Answer", icon: TypeIcon },
  { type: "paragraph", label: "Paragraph", icon: AlignLeftIcon },
  { type: "rating_scale", label: "Rating", icon: StarIcon },
  { type: "multiple_choice", label: "Multiple Choice", icon: CircleDotIcon },
  { type: "multi_select", label: "Multi Select", icon: CircleCheckIcon },
  { type: "dropdown", label: "Dropdown", icon: ChevronDownIcon },
];

function PaletteButton({ label, icon: Icon, onClick }: { label: string; icon: LucideIcon; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      // A row in the bar of a small screen, a tile in the menu at the side.
      className="h-auto min-h-pms-touch shrink-0 gap-2 px-3 py-2 text-pms-label font-normal split:min-w-24 split:flex-col split:px-2 split:py-3 split:whitespace-normal"
      onClick={onClick}
    >
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-pms-control border border-border">
        <Icon className="size-4" />
      </span>
      {label}
    </Button>
  );
}

function PaletteGroup({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} className="split:grid split:gap-3">
      <h2 id={titleId} className="sr-only text-pms-label font-semibold split:not-sr-only">
        {title}
      </h2>
      <div className="flex gap-2 split:grid split:grid-cols-2">{children}</div>
    </div>
  );
}

interface BehavioralPaletteProps {
  onAddSection: () => void;
  onAddQuestion: (type: BehavioralQuestionType) => void;
}

/**
 * What a click adds to the template. On a wide screen it stands beside the form and stays in
 * place; below that it is a bar at the bottom of the screen.
 */
export function BehavioralPalette({ onAddSection, onAddQuestion }: BehavioralPaletteProps) {
  return (
    <aside
      aria-label="Add to the template"
      className="sticky bottom-0 z-10 -mx-pms-gutter flex min-w-0 shrink-0 gap-2 overflow-x-auto border-t border-border bg-background px-pms-gutter py-3 split:static split:m-0 split:grid split:min-h-0 split:content-start split:gap-5 split:self-start split:overflow-y-auto split:rounded-pms-card split:border split:bg-card split:p-4"
    >
      <PaletteGroup title="Layout & Structure">
        <PaletteButton label="Section" icon={LayersIcon} onClick={onAddSection} />
        <PaletteButton label="Title & Desc" icon={CaseSensitiveIcon} onClick={() => onAddQuestion("title_description")} />
      </PaletteGroup>
      <PaletteGroup title="Assessment Fields">
        {FIELDS.map(({ type, label, icon }) => (
          <PaletteButton key={type} label={label} icon={icon} onClick={() => onAddQuestion(type)} />
        ))}
      </PaletteGroup>
    </aside>
  );
}
