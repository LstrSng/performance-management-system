import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BODY_CLASS,
  BODY_ROW_CLASS,
  CELL_CLASS,
  HEADER_CLASS,
  HEAD_CLASS,
  HEAD_ROW_CLASS,
  PLAIN_HEAD_CLASS,
  TABLE_CLASS,
} from "@/components/organisms/data-table-layout";

const SKELETON_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-1/3", "w-5/6"] as const;

/** Body rows with one bar per column. Widths vary so it reads like real data. */
export function SkeletonRows({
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
