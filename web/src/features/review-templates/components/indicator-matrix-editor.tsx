"use client";

import {
  MATRIX_KINDS,
  MATRIX_LIMITS,
  type MatrixKind,
} from "@pms/shared-types";

import { FormSelect } from "@/components/molecules/form-select";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MATRIX_KIND_LABELS } from "@/constants/domain-labels";
import { MatrixReference } from "@/features/review-templates/components/matrix-reference";
import { ScaleEditor } from "@/features/review-templates/components/matrix-scale-editor";
import { TableEditor } from "@/features/review-templates/components/matrix-table-editor";
import {
  matrixOfKind,
  type IndicatorMatrix,
} from "@/features/review-templates/services/indicator-matrix";
import {
  targetOf,
  type Indicator,
} from "@/features/review-templates/services/kpi-goal-template-model";

const KIND_OPTIONS = MATRIX_KINDS.map((value) => ({
  value,
  label: MATRIX_KIND_LABELS[value],
}));

const CONTROL = "min-h-pms-touch rounded-pms-control";

interface IndicatorMatrixEditorProps {
  indicator: Pick<Indicator, "id" | "direction" | "target" | "matrix">;
  /** True in the builder's preview: the matrix is shown as text, with no controls. */
  isPreview: boolean;
  /** The first problem with this matrix, shown under it. */
  error?: string;
  onChange: (matrix: IndicatorMatrix) => void;
}

/**
 * The matrix of one indicator, as in the legacy builder: no matrix, a custom
 * reference table, or a numeric threshold scale with a boundary preview. A scale may
 * set the score. A table never does.
 */
export function IndicatorMatrixEditor({
  indicator,
  isPreview,
  error,
  onChange,
}: IndicatorMatrixEditorProps) {
  const { matrix } = indicator;

  if (isPreview) {
    return matrix.kind === "none" ? null : (
      <section
        aria-label="Indicator matrix"
        className="grid min-w-0 gap-3 border-t border-border pt-4"
      >
        <MatrixReference indicator={indicator} />
      </section>
    );
  }

  return (
    <section
      aria-label="Indicator matrix"
      className="grid min-w-0 gap-4 border-t border-border pt-4"
    >
      <FormSelect<MatrixKind>
        id={`${indicator.id}-matrix-kind`}
        label="Indicator matrix"
        error={error}
        value={matrix.kind}
        options={KIND_OPTIONS}
        onChange={(kind) => {
          if (kind !== matrix.kind) {
            onChange(matrixOfKind(kind, indicator.direction, targetOf(indicator)));
          }
        }}
      />
      {matrix.kind !== "none" && (
        <Field>
          <FieldLabel htmlFor={`${indicator.id}-matrix-title`} className="text-pms-label">
            Matrix title
          </FieldLabel>
          <Input
            id={`${indicator.id}-matrix-title`}
            maxLength={MATRIX_LIMITS.titleLength}
            value={matrix.title}
            className={CONTROL}
            onChange={(event) => onChange({ ...matrix, title: event.currentTarget.value })}
          />
        </Field>
      )}
      {matrix.kind === "scale" && (
        <ScaleEditor indicator={indicator} onChange={onChange} />
      )}
      {matrix.kind === "table" && <TableEditor matrix={matrix} onChange={onChange} />}
    </section>
  );
}
