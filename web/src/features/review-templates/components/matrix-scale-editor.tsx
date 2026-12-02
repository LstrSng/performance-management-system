import { MATRIX_LIMITS, SCALE_BOUNDS, type ScaleBound } from "@pms/shared-types";

import { FormSelect } from "@/components/molecules/form-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SCALE_BOUND_LABELS } from "@/constants/domain-labels";
import { BoundaryPreview } from "@/features/review-templates/components/matrix-boundary-preview";
import {
  addScaleRow,
  matrixWithBound,
  removeScaleRow,
  type IndicatorMatrix,
} from "@/features/review-templates/services/indicator-matrix";
import {
  targetOf,
  type Indicator,
} from "@/features/review-templates/services/kpi-goal-template-model";

const BOUND_OPTIONS = SCALE_BOUNDS.map((value) => ({
  value,
  label: SCALE_BOUND_LABELS[value],
}));

const CONTROL = "min-h-pms-touch rounded-pms-control";
export const NO_UPPER_LIMIT = "No upper limit";

function scoringHelp(matrix: IndicatorMatrix): string {
  const rule =
    matrix.bound === "maximum"
      ? "Maximum thresholds increase. A row includes its maximum and starts above the previous maximum. The final row has no upper limit."
      : "Minimum thresholds start at 0 and increase. Each applies until the next minimum; the last has no upper limit.";
  const effect = matrix.scoring
    ? "This scale replaces target-met / below-target scoring."
    : "Reference only. Existing target-met / below-target scoring applies.";
  return `${rule} ${effect}`;
}

export function ScaleEditor({
  indicator,
  onChange,
}: {
  indicator: Pick<Indicator, "id" | "direction" | "target" | "matrix">;
  onChange: (matrix: IndicatorMatrix) => void;
}) {
  const { matrix } = indicator;
  const thresholdLabel = matrix.bound === "maximum" ? "Maximum actual" : "Minimum actual";

  function changeRow(
    position: number,
    changes: Partial<IndicatorMatrix["scaleRows"][number]>,
  ) {
    onChange({
      ...matrix,
      scaleRows: matrix.scaleRows.map((row, index) =>
        index === position ? { ...row, ...changes } : row,
      ),
    });
  }

  return (
    <div className="grid min-w-0 gap-4">
      <FormSelect<ScaleBound>
        id={`${indicator.id}-scale-bound`}
        label="Threshold type (changing resets scale rows)"
        value={matrix.bound}
        options={BOUND_OPTIONS}
        onChange={(bound) => {
          if (bound !== matrix.bound) {
            onChange(matrixWithBound(matrix, bound, targetOf(indicator)));
          }
        }}
      />
      <FieldLabel className="flex w-fit items-center gap-2 text-pms-label">
        <Checkbox
          aria-label="Use for scoring"
          checked={matrix.scoring}
          onCheckedChange={(checked) => onChange({ ...matrix, scoring: checked === true })}
        />
        Use for scoring
      </FieldLabel>
      <p className="text-pms-body text-muted-foreground">{scoringHelp(matrix)}</p>
      <Table scrollRegionLabel="Scale rows" className="text-pms-table">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{thresholdLabel}</TableHead>
            <TableHead scope="col">Rating label</TableHead>
            <TableHead scope="col">Score (1–5)</TableHead>
            <TableHead scope="col">Row</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.scaleRows.map((row, index) => {
            const isFinalMaximum =
              matrix.bound === "maximum" && index === matrix.scaleRows.length - 1;
            const position = index + 1;
            return (
              <TableRow key={index}>
                <TableCell>
                  {row.threshold === null ? (
                    NO_UPPER_LIMIT
                  ) : (
                    <Input
                      type="number"
                      step="any"
                      min={0}
                      aria-label={`${thresholdLabel}, row ${position}`}
                      value={row.threshold}
                      className={CONTROL}
                      onChange={(event) =>
                        changeRow(index, { threshold: event.currentTarget.value })
                      }
                    />
                  )}
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Rating label, row ${position}`}
                    maxLength={MATRIX_LIMITS.labelLength}
                    value={row.label}
                    className={CONTROL}
                    onChange={(event) => changeRow(index, { label: event.currentTarget.value })}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="any"
                    min={1}
                    max={5}
                    aria-label={`Score, row ${position}`}
                    value={row.score}
                    className={CONTROL}
                    onChange={(event) => changeRow(index, { score: event.currentTarget.value })}
                  />
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-pms-touch"
                    aria-label={`Remove row ${position}`}
                    disabled={isFinalMaximum || matrix.scaleRows.length <= 1}
                    title={isFinalMaximum ? "The final row keeps all higher actuals covered." : undefined}
                    onClick={() => onChange(removeScaleRow(matrix, index))}
                  >
                    Remove row
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Button
        type="button"
        variant="outline"
        className="min-h-pms-touch justify-self-start"
        disabled={matrix.scaleRows.length >= MATRIX_LIMITS.scaleRows}
        onClick={() => onChange(addScaleRow(matrix))}
      >
        Add row
      </Button>
      <BoundaryPreview indicator={indicator} />
    </div>
  );
}
