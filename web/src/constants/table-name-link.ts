/**
 * A link in a table row. Its invisible area spreads over the whole row (the row is the positioned
 * parent: see `DataTable`), so a click anywhere in the row opens it and the row stays as tall as
 * its text. It has no underline: the row shows the hover. A control of the row that must stay
 * clickable sits above it (`relative z-10`).
 */
export const TOUCH_LINK_CLASS = "rounded-pms-control after:absolute after:inset-0";

/** The name that opens a row, dark and bold as in Figma. */
export const TABLE_NAME_LINK_CLASS = `${TOUCH_LINK_CLASS} font-semibold text-foreground`;

/** The blue link that opens a row of a list with no new design yet. */
export const TABLE_PRIMARY_LINK_CLASS = `${TOUCH_LINK_CLASS} font-medium text-primary`;
