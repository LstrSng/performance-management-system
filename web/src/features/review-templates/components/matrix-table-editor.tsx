import { MATRIX_LIMITS } from "@pms/shared-types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  addTableColumn,
  addTableRow,
  removeTableColumn,
  removeTableRow,
  type IndicatorMatrix,
} from "@/features/review-templates/services/indicator-matrix";

const CONTROL = "min-h-pms-touch rounded-pms-control";

export function TableEditor({
  matrix,
  onChange,
}: {
  matrix: IndicatorMatrix;
  onChange: (matrix: IndicatorMatrix) => void;
}) {
  function changeColumn(position: number, label: string) {
    onChange({
      ...matrix,
      columns: matrix.columns.map((column, index) => (index === position ? label : column)),
    });
  }

  function changeCell(row: number, column: number, value: string) {
    onChange({
      ...matrix,
      rows: matrix.rows.map((cells, index) =>
        index === row ? cells.map((cell, at) => (at === column ? value : cell)) : cells,
      ),
    });
  }

  return (
    <div className="grid min-w-0 gap-4">
      <p className="text-pms-body text-muted-foreground">
        Add your own columns and rows for reference. This table does not change scoring.
      </p>
      <Table scrollRegionLabel="Reference table" className="text-pms-table">
        <TableHeader>
          <TableRow>
            {matrix.columns.map((column, index) => (
              <TableHead key={index} scope="col">
                <div className="grid gap-2">
                  <Input
                    aria-label={`Column ${index + 1} label`}
                    maxLength={MATRIX_LIMITS.labelLength}
                    value={column}
                    className={CONTROL}
                    onChange={(event) => changeColumn(index, event.currentTarget.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-pms-touch"
                    aria-label={`Remove column ${index + 1}`}
                    disabled={matrix.columns.length <= 1}
                    onClick={() => onChange(removeTableColumn(matrix, index))}
                  >
                    Remove column
                  </Button>
                </div>
              </TableHead>
            ))}
            <TableHead scope="col">Row</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.rows.map((cells, rowIndex) => (
            <TableRow key={rowIndex}>
              {cells.map((cell, columnIndex) => (
                <TableCell key={columnIndex}>
                  <Input
                    aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`}
                    maxLength={MATRIX_LIMITS.cellLength}
                    value={cell}
                    className={CONTROL}
                    onChange={(event) => changeCell(rowIndex, columnIndex, event.currentTarget.value)}
                  />
                </TableCell>
              ))}
              <TableCell>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-pms-touch"
                  aria-label={`Remove row ${rowIndex + 1}`}
                  disabled={matrix.rows.length <= 1}
                  onClick={() => onChange(removeTableRow(matrix, rowIndex))}
                >
                  Remove row
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-pms-touch"
          disabled={matrix.rows.length >= MATRIX_LIMITS.tableRows}
          onClick={() => onChange(addTableRow(matrix))}
        >
          Add row
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-pms-touch"
          disabled={matrix.columns.length >= MATRIX_LIMITS.tableColumns}
          onClick={() => onChange(addTableColumn(matrix))}
        >
          Add column
        </Button>
      </div>
    </div>
  );
}
