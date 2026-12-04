/** The red star of a required field. The field itself says "required" to a screen reader. */
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-destructive">
      *
    </span>
  );
}
