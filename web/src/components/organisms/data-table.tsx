import { Fragment, type ReactNode } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { MaskIcon } from "@/components/atoms/mask-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** Shared with the skeleton, so the two never drift apart. */
const HEADER_CLASS = "bg-(--pms-table-header) uppercase text-pms-label max-sm:block [&_tr]:hover:bg-transparent";
const HEAD_CLASS = "px-5 font-semibold text-(color:--pms-table-header-text)";
const CELL_CLASS = "px-5 py-3 max-sm:block max-sm:py-1.5 max-sm:text-start max-sm:whitespace-normal max-sm:wrap-anywhere";
/*
 * Below the small breakpoint each row stacks into a block, parted from the next by its divider. The
 * display change would drop the table roles in some browsers, so every part states its role.
 */
const TABLE_CLASS = "text-pms-table max-sm:block";
const BODY_CLASS = "max-sm:block";
const HEAD_ROW_CLASS = "max-sm:flex max-sm:flex-wrap max-sm:items-center";
const BODY_ROW_CLASS = "max-sm:block max-sm:py-2";
/** A heading with no control: on a phone each value names itself, so only assistive technology reads it. */
const PLAIN_HEAD_CLASS = "max-sm:sr-only";

type RowId = string | number;
export type SortDirection = "asc" | "desc";

interface DataTableColumn<Row> {
  id: string;
  heading: string;
  align?: "start" | "end";
  /** Shows a sort button in the header. Requires the `sort` prop. */
  sortable?: boolean;
  renderCell: (row: Row) => ReactNode;
}

interface DataTableSort {
  columnId: string | null;
  direction: SortDirection;
  onChange: (columnId: string, direction: SortDirection) => void;
}

interface DataTableSelection<Row> {
  selectedIds: ReadonlySet<RowId>;
  onChange: (selectedIds: Set<RowId>) => void;
  /** Accessible name for a row checkbox, for example the employee name. */
  getRowLabel: (row: Row) => string;
}

interface DataTableExpansion<Row> {
  expandedIds: ReadonlySet<RowId>;
  onToggle: (rowId: RowId) => void;
  renderExpanded: (row: Row) => ReactNode;
  getRowLabel: (row: Row) => string;
}

interface DataTableProps<Row> {
  caption: string;
  columns: readonly [DataTableColumn<Row>, ...DataTableColumn<Row>[]];
  rows: readonly Row[];
  getRowId: (row: Row) => RowId;
  emptyMessage: string;
  /** Replaces the plain empty message, for example an `Empty` with an action. */
  emptyState?: ReactNode;
  isLoading?: boolean;
  /** Skeleton row count while loading. */
  loadingRows?: number;
  sort?: DataTableSort;
  selection?: DataTableSelection<Row>;
  expansion?: DataTableExpansion<Row>;
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowId,
  emptyMessage,
  emptyState,
  isLoading = false,
  loadingRows = 5,
  sort,
  selection,
  expansion,
}: DataTableProps<Row>) {
  const columnCount =
    columns.length + (selection ? 1 : 0) + (expansion ? 1 : 0);
  // On a phone only a sort button or the select-all box gives the heading row something to show.
  const hasHeadingControl = Boolean(selection || (sort && columns.some((column) => column.sortable)));
  const rowIds = rows.map(getRowId);
  const selectedCount = rowIds.filter((id) =>
    selection?.selectedIds.has(id),
  ).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;
  const someSelected = selectedCount > 0 && !allSelected;

  function toggleAll(checked: boolean) {
    if (!selection) return;
    const next = new Set(selection.selectedIds);
    for (const id of rowIds) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    selection.onChange(next);
  }

  function toggleRow(id: RowId, checked: boolean) {
    if (!selection) return;
    const next = new Set(selection.selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    selection.onChange(next);
  }

  return (
    <Table
      role="table"
      scrollRegionLabel={caption}
      className={TABLE_CLASS}
      aria-busy={isLoading || undefined}
    >
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader role="rowgroup" className={hasHeadingControl ? HEADER_CLASS : `${HEADER_CLASS} max-sm:sr-only`}>
        <TableRow role="row" className={HEAD_ROW_CLASS}>
          {expansion && (
            <TableHead role="columnheader" scope="col" className={`sm:w-10 ${HEAD_CLASS} ${PLAIN_HEAD_CLASS}`}>
              <span className="sr-only">Expand row</span>
            </TableHead>
          )}
          {selection && (
            <TableHead role="columnheader" scope="col" className={`sm:w-10 ${HEAD_CLASS}`}>
              <Checkbox
                aria-label="Select all rows"
                checked={allSelected}
                indeterminate={someSelected}
                disabled={rows.length === 0 || isLoading}
                onCheckedChange={toggleAll}
              />
            </TableHead>
          )}
          {columns.map((column) => {
            const active = sort?.columnId === column.id;
            const ariaSort = !sort?.columnId || !column.sortable
              ? undefined
              : active
                ? sort.direction === "asc"
                  ? "ascending"
                  : "descending"
                : "none";
            return (
              <TableHead
                key={column.id}
                role="columnheader"
                scope="col"
                aria-sort={ariaSort}
                className={`${HEAD_CLASS} ${column.align === "end" ? "text-end" : "text-start"} ${column.sortable && sort ? "" : PLAIN_HEAD_CLASS}`}
              >
                {column.sortable && sort ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="-mx-2 h-auto max-w-full min-h-pms-touch rounded-pms-control text-start font-semibold uppercase"
                    onClick={() =>
                      sort.onChange(
                        column.id,
                        active && sort.direction === "asc" ? "desc" : "asc",
                      )
                    }
                  >
                    <span className="text-pms-label">{column.heading}</span>
                    {/* One icon in every state, as in the design. The header states the direction to assistive technology. */}
                    <MaskIcon file="sort" className="size-4" />
                  </Button>
                ) : (
                  column.heading
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup" className={BODY_CLASS}>
        {isLoading ? (
          <SkeletonRows
            rows={loadingRows}
            columnCount={columns.length}
            leadingCells={(selection ? 1 : 0) + (expansion ? 1 : 0)}
          />
        ) : rows.length === 0 ? (
          <TableRow role="row" className={BODY_ROW_CLASS}>
            <TableCell
              role="cell"
              colSpan={columnCount}
              className={emptyState == null ? "p-0 whitespace-normal max-sm:block" : "px-5 py-6 text-center whitespace-normal text-muted-foreground max-sm:block"}
            >
              {emptyState ?? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>{emptyMessage}</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              )}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => {
            const id = getRowId(row);
            const expanded = expansion?.expandedIds.has(id) ?? false;
            return (
              <Fragment key={id}>
                <TableRow
                  role="row"
                  className={BODY_ROW_CLASS}
                  data-state={selection?.selectedIds.has(id) ? "selected" : undefined}
                >
                  {expansion && (
                    <TableCell role="cell" className={`sm:w-10 ${CELL_CLASS}`}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="min-h-pms-touch min-w-pms-touch rounded-pms-control"
                        aria-expanded={expanded}
                        aria-label={`${expanded ? "Collapse" : "Expand"} ${expansion.getRowLabel(row)}`}
                        onClick={() => expansion.onToggle(id)}
                      >
                        {expanded ? (
                          <ChevronDownIcon aria-hidden="true" />
                        ) : (
                          <ChevronRightIcon aria-hidden="true" />
                        )}
                      </Button>
                    </TableCell>
                  )}
                  {selection && (
                    <TableCell role="cell" className={`sm:w-10 ${CELL_CLASS}`}>
                      <Checkbox
                        aria-label={`Select ${selection.getRowLabel(row)}`}
                        checked={selection.selectedIds.has(id)}
                        onCheckedChange={(checked) => toggleRow(id, checked)}
                      />
                    </TableCell>
                  )}
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      role="cell"
                      className={column.align === "end" ? `text-end tabular-nums ${CELL_CLASS}` : CELL_CLASS}
                    >
                      {/* A real element, hidden from assistive technology: it reads the column header. */}
                      <span aria-hidden="true" data-slot="cell-label" className="block text-pms-label text-muted-foreground sm:hidden">
                        {column.heading}
                      </span>
                      {column.renderCell(row)}
                    </TableCell>
                  ))}
                </TableRow>
                {expansion && expanded && (
                  <TableRow role="row" className={`bg-muted/30 hover:bg-muted/30 ${BODY_ROW_CLASS}`}>
                    <TableCell
                      role="cell"
                      colSpan={columnCount}
                      className={`${CELL_CLASS} whitespace-normal`}
                    >
                      {expansion.renderExpanded(row)}
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}

const SKELETON_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-1/3", "w-5/6"] as const;

/** Body rows with one bar per column. Widths vary so it reads like real data. */
function SkeletonRows({
  rows,
  columnCount,
  leadingCells,
}: {
  rows: number;
  columnCount: number;
  /** Narrow cells for the expand and select columns. */
  leadingCells: number;
}) {
  return Array.from({ length: rows }, (_, rowIndex) => (
    <TableRow key={rowIndex} role="row" className={`hover:bg-transparent ${BODY_ROW_CLASS}`}>
      {Array.from({ length: leadingCells }, (_, cellIndex) => (
        <TableCell key={`lead-${cellIndex}`} role="cell" className={`sm:w-10 ${CELL_CLASS}`}>
          <Skeleton className="size-4" />
        </TableCell>
      ))}
      {Array.from({ length: columnCount }, (_, columnIndex) => (
        <TableCell key={columnIndex} role="cell" className={CELL_CLASS}>
          <Skeleton
            className={`h-5 ${SKELETON_WIDTHS[(rowIndex + columnIndex) % SKELETON_WIDTHS.length]}`}
          />
        </TableCell>
      ))}
    </TableRow>
  ));
}

interface DataTableSkeletonProps {
  /** Real column headings. Shown as text because they are known before the data. */
  headings?: readonly string[];
  /** Used when `headings` is not given. */
  columnCount?: number;
  rows?: number;
  selectable?: boolean;
  expandable?: boolean;
  /** The real table has a sort button, so its heading row stays on a phone. */
  hasSort?: boolean;
}

/** Same table, header height, and cell padding as `DataTable`, for loading routes. */
export function DataTableSkeleton({
  headings,
  columnCount = 5,
  rows = 8,
  selectable = false,
  expandable = false,
  hasSort = false,
}: DataTableSkeletonProps) {
  const columns = headings?.length ?? columnCount;
  return (
    <div aria-hidden="true">
      <Table className={TABLE_CLASS}>
        <TableHeader className={selectable || hasSort ? HEADER_CLASS : `${HEADER_CLASS} max-sm:sr-only`}>
          <TableRow className={HEAD_ROW_CLASS}>
            {expandable && <TableHead scope="col" className={`sm:w-10 ${HEAD_CLASS} ${PLAIN_HEAD_CLASS}`} />}
            {selectable && (
              <TableHead scope="col" className={`sm:w-10 ${HEAD_CLASS}`}>
                <Skeleton className="size-4" />
              </TableHead>
            )}
            {Array.from({ length: columns }, (_, index) => (
              <TableHead key={index} scope="col" className={`${HEAD_CLASS} text-start ${PLAIN_HEAD_CLASS}`}>
                {headings?.[index] ?? <Skeleton className="h-4 w-20" />}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className={BODY_CLASS}>
          <SkeletonRows
            rows={rows}
            columnCount={columns}
            leadingCells={(selectable ? 1 : 0) + (expandable ? 1 : 0)}
          />
        </TableBody>
      </Table>
    </div>
  );
}
