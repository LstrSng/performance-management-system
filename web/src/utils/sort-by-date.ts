/** A new list in date order. Rows with no date stay at the end in both directions, and equal dates keep their order. */
export function sortByDate<Row>(rows: readonly Row[], dateOf: (row: Row) => string | null, direction: "asc" | "desc"): Row[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = dateOf(a);
    const right = dateOf(b);
    return left && right ? left.localeCompare(right) * sign : Number(!left) - Number(!right);
  });
}
