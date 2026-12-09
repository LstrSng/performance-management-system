import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGet = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookieGet }) }));
vi.mock("next/server", () => ({ connection: async () => {} }));

const fetchEmployees = vi.fn();
const fetchEmployee = vi.fn();
vi.mock("@/features/employees/api/employee-requests", () => ({
  fetchEmployees: (...args: unknown[]) => fetchEmployees(...args),
  fetchEmployee: (...args: unknown[]) => fetchEmployee(...args),
}));

import { DEFAULT_EMPLOYEE_PARAMS, toEmployeeApiQuery } from "@/features/employees/services/employee-list-params";
import { getEmployee, getEmployees } from "@/features/employees/services/employee-reader";
import { RECORD } from "../utils/employee-fixtures";

const PAGE = { items: [RECORD], page: 1, pageSize: 20, pageCount: 1, total: 1 };

describe("employee reader", () => {
  beforeEach(() => {
    cookieGet.mockReset().mockReturnValue({ value: "token" });
    fetchEmployees.mockReset();
    fetchEmployee.mockReset();
  });

  it("reads a page with the filters as the API query", async () => {
    fetchEmployees.mockResolvedValue({ status: 200, data: PAGE });

    const result = await getEmployees(toEmployeeApiQuery({ ...DEFAULT_EMPLOYEE_PARAMS, q: "iging", status: "active" }));

    expect(fetchEmployees).toHaveBeenCalledWith("token", "page=1&pageSize=10&search=iging&status=active");
    expect(result).toEqual({ kind: "ok", data: PAGE });
  });

  it.each([
    [401, "signed_out"],
    [403, "forbidden"],
    [404, "not_found"],
    [500, "unavailable"],
  ])("maps a %i to %s", async (status, kind) => {
    fetchEmployee.mockResolvedValue({ status, data: {} });
    expect(await getEmployee(RECORD.guid!)).toEqual({ kind });
  });

  it("is signed out without a session cookie, and asks nothing of the API", async () => {
    cookieGet.mockReturnValue(undefined);
    expect(await getEmployees(toEmployeeApiQuery(DEFAULT_EMPLOYEE_PARAMS))).toEqual({ kind: "signed_out" });
    expect(fetchEmployees).not.toHaveBeenCalled();
  });

  it("treats an id that is not a guid as not found, without a request", async () => {
    expect(await getEmployee("21")).toEqual({ kind: "not_found" });
    expect(fetchEmployee).not.toHaveBeenCalled();
  });

  it("is unavailable when the response does not match the record", async () => {
    fetchEmployee.mockResolvedValue({ status: 200, data: { ...RECORD, status: "archived" } });
    expect(await getEmployee(RECORD.guid!)).toEqual({ kind: "unavailable" });
  });

  it("is unavailable, with no error text, when the request throws", async () => {
    fetchEmployees.mockRejectedValue(new Error("connect ECONNREFUSED Authorization: Bearer token"));
    expect(await getEmployees(toEmployeeApiQuery(DEFAULT_EMPLOYEE_PARAMS))).toEqual({ kind: "unavailable" });
  });
});
