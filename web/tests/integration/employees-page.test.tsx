import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const getEmployees = vi.fn();
const getEmployee = vi.fn();
vi.mock("@/features/employees/services/employee-reader", () => ({
  getEmployees: (...args: unknown[]) => getEmployees(...args),
  getEmployee: (...args: unknown[]) => getEmployee(...args),
}));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser: async () => ({ role: "ADMIN" }) }));
vi.mock("@/features/lookups/services/lookup-reader", () => ({ getLookups: async () => EMPTY_LOOKUPS }));

import EmployeesPage from "@/app/(workspace)/employees/page";
import { EmployeeViewDialog } from "@/features/employees/components/employee-view-dialog";
import { EMPTY_LOOKUPS } from "@/features/lookups/services/lookup-types";
import { RECORD } from "../utils/employee-fixtures";

type AnyElement = ReactElement<{ children?: ReactNode; searchParams?: unknown }>;

/** Depth-first search of an element tree (props.children only). */
function find(node: ReactNode, match: (element: AnyElement) => boolean): AnyElement | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = find(child, match);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement(node)) return undefined;
  const element = node as AnyElement;
  return match(element) ? element : find(element.props.children, match);
}

/** The key of the details modal the page renders for these search params. */
async function dialogKey(searchParams: Record<string, string>) {
  const page = EmployeesPage({ searchParams: Promise.resolve(searchParams) }) as AnyElement;
  const employees = find(page, (element) => element.props.searchParams !== undefined);
  const render = employees!.type as (props: AnyElement["props"]) => Promise<ReactNode>;
  const dialog = find(await render(employees!.props), (element) => element.type === EmployeeViewDialog);
  return dialog?.key;
}

describe("EmployeesPage", () => {
  beforeEach(() => {
    getEmployees.mockReset().mockResolvedValue({
      kind: "ok",
      data: { items: [RECORD], page: 1, pageSize: 10, pageCount: 1, total: 1 },
    });
    getEmployee.mockReset();
  });

  it("keys the details modal by guid only, so saving an edit does not reopen it", async () => {
    getEmployee.mockResolvedValue({ kind: "ok", data: { ...RECORD, updatedAt: "2026-12-04T05:00:00Z" } });
    const first = await dialogKey({ employee: RECORD.guid! });
    getEmployee.mockResolvedValue({ kind: "ok", data: { ...RECORD, updatedAt: "2026-12-04T05:30:00Z" } });
    const afterSave = await dialogKey({ employee: RECORD.guid! });

    expect(first).toBe(RECORD.guid);
    expect(afterSave).toBe(first);
  });

  it("gives another employee a new modal", async () => {
    const other = { ...RECORD, guid: "33333333-3333-4333-8333-333333333333" };
    getEmployee.mockResolvedValue({ kind: "ok", data: other });

    expect(await dialogKey({ employee: other.guid })).toBe(other.guid);
  });
});
