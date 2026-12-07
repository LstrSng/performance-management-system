/** Shared with the skeleton, so the two never drift apart. */
export const HEADER_CLASS = "bg-(--pms-table-header) uppercase text-pms-label max-sm:block [&_tr]:hover:bg-transparent";
export const HEAD_CLASS = "px-5 font-semibold text-(color:--pms-table-header-text)";
export const CELL_CLASS = "px-5 py-3 max-sm:block max-sm:py-1.5 max-sm:text-start max-sm:whitespace-normal max-sm:wrap-anywhere";
/*
 * Below the small breakpoint each row stacks into a block, parted from the next by its divider. The
 * display change would drop the table roles in some browsers, so every part states its role.
 */
export const TABLE_CLASS = "text-pms-table max-sm:block";
export const BODY_CLASS = "max-sm:block";
export const HEAD_ROW_CLASS = "max-sm:flex max-sm:flex-wrap max-sm:items-center";
/** The row is the area that a link in it spreads over. */
export const BODY_ROW_CLASS = "relative max-sm:block max-sm:py-2";
/** A heading with no control: on a phone each value names itself, so only assistive technology reads it. */
export const PLAIN_HEAD_CLASS = "max-sm:sr-only";
