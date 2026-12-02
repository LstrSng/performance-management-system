import {
  indicatorMatrixErrors,
  scaleBoundarySamples,
  scaleDirectionConflicts,
  scaleScore,
} from "@pms/shared-types";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { KPI_DIRECTION_LABELS } from "@/constants/domain-labels";
import { toMatrixInput } from "@/features/review-templates/services/indicator-matrix";
import {
  targetOf,
  type Indicator,
} from "@/features/review-templates/services/kpi-goal-template-model";

/** What the scale scores at zero, just below the target, at it, and just above it. */
export function BoundaryPreview({
  indicator,
}: {
  indicator: Pick<Indicator, "direction" | "target" | "matrix">;
}) {
  const input = toMatrixInput(indicator);
  const errors = indicatorMatrixErrors(input);
  const { matrix } = indicator;

  return (
    <section
      aria-label="Boundary score preview"
      aria-live="polite"
      className="grid min-w-0 gap-2 text-pms-label"
    >
      <h5 className="font-semibold">Boundary score preview</h5>
      {errors.length > 0 ? (
        <p className="text-muted-foreground">{errors.join(" ")}</p>
      ) : (
        <>
          {scaleDirectionConflicts(indicator.direction, input.scales) && (
            <p role="status" className="text-(color:--pms-ink-on-tint)">
              Scale scoring conflicts with the indicator’s{" "}
              {KPI_DIRECTION_LABELS[indicator.direction]} direction. Review the
              custom scores and boundaries; they have been kept unchanged.
            </p>
          )}
          <p className="text-muted-foreground">
            {matrix.scoring
              ? "These matrix scores apply to actual results."
              : "Proposed matrix scores. Enable Use for scoring to apply them."}
          </p>
          <Table className="text-pms-table tabular-nums">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Check</TableHead>
                <TableHead scope="col">Actual</TableHead>
                <TableHead scope="col">Matrix score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scaleBoundarySamples(targetOf(indicator)).map((sample) => {
                const score = scaleScore(input, sample.actual);
                return (
                  <TableRow key={sample.label}>
                    <TableCell>{sample.label}</TableCell>
                    <TableCell>{Number(sample.actual.toPrecision(10))}</TableCell>
                    <TableCell>
                      {sample.actual < 0
                        ? "Outside nonnegative actual range"
                        : score === null
                          ? "No score"
                          : `${score}/5`}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </>
      )}
    </section>
  );
}
