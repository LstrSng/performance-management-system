import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}));
const redirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirect(...args),
}));

const getEmployees = vi.fn();
const getEmployee = vi.fn();
vi.mock("@/features/employees/services/employee-reader", () => ({
  getEmployees: (...args: unknown[]) => getEmployees(...args),
  getEmployee: (...args: unknown[]) => getEmployee(...args),
}));
let role: string | null = "MANAGER";
vi.mock("@/features/auth/services/current-user", () => ({
  getCurrentUser: async () => (role ? { role } : null),
}));
vi.mock("@/features/lookups/services/lookup-reader", () => ({
  getLookups: async () => EMPTY_LOOKUPS,
}));

import MyTeamPage from "@/app/(workspace)/my-team/page";
import { EmployeeNotice } from "@/features/employees/components/employee-notice";
import { EmployeeTeamListing } from "@/features/employees/components/employee-team-listing";
import { EmployeeViewDialog } from "@/features/employees/components/employee-view-dialog";
import { EMPTY_LOOKUPS } from "@/features/lookups/services/lookup-types";
import { RECORD } from "../utils/employee-fixtures";

type AnyElement = ReactElement<
  Record<string, unknown> & { children?: ReactNode }
>;

function find(
  node: ReactNode,
  match: (element: AnyElement) => boolean,
): AnyElement | undefined {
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

/** Renders the list part of the page for these search params. */
async function renderTeam(searchParams: Record<string, string>) {
  const page = MyTeamPage({
    searchParams: Promise.resolve(searchParams),
  }) as AnyElement;
  const team = find(
    page,
    (element) => element.props.searchParams !== undefined,
  );
  const render = team!.type as (
    props: AnyElement["props"],
  ) => Promise<ReactNode>;
  return render(team!.props);
}

describe("MyTeamPage", () => {
  beforeEach(() => {
    getEmployees.mockReset().mockResolvedValue({
      kind: "ok",
      data: { items: [RECORD], page: 1, pageSize: 10, pageCount: 1, total: 1 },
    });
    getEmployee.mockReset();
    role = "MANAGER";
    redirect.mockReset();
  });

  it("lists the manager's team with the URL filters", async () => {
    const tree = await renderTeam({
      department: "Finance",
      assignmentStatus: "pending",
    });

    expect(getEmployees).toHaveBeenCalledWith(
      "page=1&pageSize=10&department=Finance&assignmentStatus=pending",
    );
    expect(
      find(tree, (element) => element.type === EmployeeTeamListing),
    ).toBeTruthy();
  });

  it.each([
    ["ADMIN", "not_manager"],
    ["USER", "forbidden"],
    [null, "signed_out"],
  ] as const)(
    "shows %s the %s notice and reads no rows",
    async (current, kind) => {
      role = current;
      const tree = await renderTeam({});

      expect(getEmployees).not.toHaveBeenCalled();
      expect(
        find(tree, (element) => element.type === EmployeeNotice)?.props.kind,
      ).toBe(kind);
    },
  );

  it("goes to the last page when the page is past the end", async () => {
    getEmployees.mockResolvedValue({
      kind: "ok",
      data: { items: [], page: 5, pageSize: 10, pageCount: 2, total: 12 },
    });
    await renderTeam({ page: "5", assignmentStatus: "pending" });

    expect(redirect).toHaveBeenCalledWith(
      "/my-team?assignmentStatus=pending&page=2",
    );
  });

  it("opens no details modal, even with an employee in the URL", async () => {
    const tree = await renderTeam({ employee: RECORD.guid! });

    expect(getEmployee).not.toHaveBeenCalled();
    expect(
      find(tree, (element) => element.type === EmployeeViewDialog),
    ).toBeUndefined();
  });
});
