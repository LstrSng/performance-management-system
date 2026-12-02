/** The text of a cell or a row without the column names that a phone layout puts in each cell. */
export function cellText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const label of copy.querySelectorAll('[data-slot="cell-label"]')) label.remove();
  return copy.textContent ?? "";
}
