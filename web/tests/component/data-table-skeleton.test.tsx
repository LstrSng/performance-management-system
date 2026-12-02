import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";

const bodyRows = (container: HTMLElement) => Array.from(container.querySelectorAll("tbody tr"));
const cellsOf = (row: Element) => row.querySelectorAll("td");

describe("DataTableSkeleton", () => {
  it("draws eight rows of five columns when nothing is said", () => {
    const { container } = render(<DataTableSkeleton />);

    expect(bodyRows(container)).toHaveLength(8);
    expect(cellsOf(bodyRows(container)[0]!)).toHaveLength(5);
    expect(container.querySelectorAll("thead th")).toHaveLength(5);
  });

  it("draws the rows and the headings that it is given, and the headings as text", () => {
    const { container } = render(<DataTableSkeleton headings={["Name", "Status"]} rows={3} />);

    expect(bodyRows(container)).toHaveLength(3);
    expect(cellsOf(bodyRows(container)[0]!)).toHaveLength(2);
    expect(Array.from(container.querySelectorAll("thead th")).map((cell) => cell.textContent)).toEqual(["Name", "Status"]);
  });

  it("adds a narrow cell for the select column, and one for the expand column", () => {
    const { container: selectable } = render(<DataTableSkeleton columnCount={3} selectable />);
    const { container: both } = render(<DataTableSkeleton columnCount={3} selectable expandable />);

    expect(cellsOf(bodyRows(selectable)[0]!)).toHaveLength(4);
    expect(selectable.querySelectorAll("thead th")).toHaveLength(4);
    expect(cellsOf(bodyRows(both)[0]!)).toHaveLength(5);
    expect(both.querySelectorAll("thead th")).toHaveLength(5);
  });

  // The real table keeps its heading row on a phone only when it has a control in it: a select box or a sort button.
  it("keeps the heading row on a phone for a table with a select box or a sort button, and hides it otherwise", () => {
    const hidden = (element: HTMLElement) => element.querySelector("thead")?.className.includes("max-sm:sr-only");

    expect(hidden(render(<DataTableSkeleton />).container)).toBe(true);
    expect(hidden(render(<DataTableSkeleton selectable />).container)).toBe(false);
    expect(hidden(render(<DataTableSkeleton hasSort />).container)).toBe(false);
  });
});
