/**
 * A link in a table row. An invisible area gives it the full touch height, so the row is
 * only as tall as its text. The underline shows on hover and focus.
 */
export const TOUCH_LINK_CLASS =
  "relative inline-block rounded-pms-control after:absolute after:inset-x-0 after:top-1/2 after:h-pms-touch after:-translate-y-1/2 hover:underline focus-visible:underline";

/** The name that opens a row, dark and bold as in Figma. */
export const TABLE_NAME_LINK_CLASS = `${TOUCH_LINK_CLASS} font-semibold text-foreground`;

/** The blue link that opens a row of a list with no new design yet. */
export const TABLE_PRIMARY_LINK_CLASS = `${TOUCH_LINK_CLASS} font-medium text-primary`;
