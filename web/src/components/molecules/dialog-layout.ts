/**
 * The one layout of every confirmation, as in the design: the title and Close over a rule, the
 * words, then a rule over the buttons at the right.
 */
export const DIALOG_BOX_CLASS = "gap-0 rounded-pms-overlay p-0";
export const DIALOG_HEAD_CLASS = "flex items-center justify-between gap-3 border-b border-border py-2 pr-2 pl-5";
export const DIALOG_TITLE_CLASS = "text-pms-card-title";
export const DIALOG_WORDS_CLASS = "px-5 py-5 text-pms-body text-foreground";
export const DIALOG_CLOSE_CLASS = "min-h-pms-touch min-w-pms-touch";
export const DIALOG_FOOTER_CLASS = "m-0 border-t border-border bg-transparent px-5 py-4";
/** A button that throws work away: solid red, with the canvas color as its text in both themes. */
export const DIALOG_DESTRUCTIVE_CLASS =
  "bg-destructive text-background hover:bg-destructive hover:brightness-95 dark:bg-destructive dark:hover:bg-destructive";
