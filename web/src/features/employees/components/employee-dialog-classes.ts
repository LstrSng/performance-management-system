/**
 * The frame of the employee dialogs, as in the sample design: a header with a
 * bottom border, a body that scrolls, and a footer with a top border.
 */
export const EMPLOYEE_DIALOG_CLASS = "flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl";
export const EMPLOYEE_DIALOG_HEADER_CLASS = "gap-1 border-b border-border px-6 py-5 pe-12";
export const EMPLOYEE_DIALOG_BODY_CLASS = "grid min-h-0 flex-1 gap-5 overflow-y-auto px-6 py-5";
export const EMPLOYEE_DIALOG_FOOTER_CLASS =
  "flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end";
/**
 * the global 3px outline (surfaces.css, unlayered, so it needs !) plus the 3px ring.
 * Here focus is the 1px border and a 1px ring, both solid --pms-focus: a 2px edge
 * that stays visible at 3 to 1. Errors get the same 1px ring.
 */
export const EMPLOYEE_CONTROL_CLASS =
  "min-h-pms-touch focus-visible:outline-none! focus-visible:ring-1 focus-visible:ring-ring aria-invalid:ring-1";

/**
 * the small attachment card too plain). Highlights while a file is dragged over it.
 */
export const PHOTO_DROP_ZONE_CLASS =
  "w-full gap-4 p-4 has-data-[slot=attachment-content]:p-4 has-data-[slot=attachment-media]:p-4 sm:gap-5 sm:p-5 sm:has-data-[slot=attachment-content]:p-5 sm:has-data-[slot=attachment-media]:p-5 data-[state=idle]:border-2 data-[state=idle]:bg-muted/30 data-dragging:border-ring data-dragging:bg-muted/60";
