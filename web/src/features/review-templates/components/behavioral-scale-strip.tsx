import { RATING_LABELS } from "@/constants/domain-labels";

const SCALE = [1, 2, 3, 4, 5] as const;

/** The five steps of a rating scale question, in order, as tiles to look at. */
export function BehavioralScaleStrip() {
  return (
    <div className="@container min-w-0">
      <ol aria-label="Rating scale" className="grid grid-cols-2 gap-2 rounded-pms-control border border-border p-2 @md:grid-cols-5">
        {SCALE.map((step) => (
          <li key={step} className="grid min-h-16 content-center justify-items-center rounded-pms-control border border-border bg-card px-1 text-center">
            <span className="text-pms-card-title tabular-nums">{step}</span>
            <span className="text-pms-label text-(color:--pms-subtitle)">{RATING_LABELS[step]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
