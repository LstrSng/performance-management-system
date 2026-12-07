import { describe, expect, it } from "vitest";

import {
  DEFAULT_EMPLOYEE_PARAMS,
  buildEmployeeHref,
  parseEmployeeListParams,
  toEmployeeApiQuery,
} from "@/features/employees/services/employee-list-params";

const GUID = "284ddc9e-ebe4-468d-945f-fb18af72e622";

describe("parseEmployeeListParams", () => {
  it("reads every filter, the page, and the open employee from the URL, and keeps 10 rows whatever pageSize says", () => {
    expect(
      parseEmployeeListParams({
        q: "  maria ",
        department: "Finance",
        position: "Analyst",
        employmentStatus: "regular",
        status: "inactive",
        page: "3",
        pageSize: "50",
        employee: GUID,
      }),
    ).toEqual({
      q: "maria",
      department: "Finance",
      position: "Analyst",
      employmentStatus: "regular",
      status: "inactive",
      page: 3,
      pageSize: 10,
      employee: GUID,
    });
  });

  it.each([
    { employmentStatus: "intern" },
    { status: "archived" },
    { page: "0" },
    { page: "-1" },
    { page: "abc" },
    { pageSize: "7" },
  ])("falls back to the default for an invalid value (%j)", (raw) => {
    expect(parseEmployeeListParams(raw)).toEqual(DEFAULT_EMPLOYEE_PARAMS);
  });

  it("takes the page size from its cookie, never from the URL, and falls back to 10", () => {
    expect(parseEmployeeListParams({ pageSize: "50" }, "20").pageSize).toBe(20);
    expect(parseEmployeeListParams({}, "7").pageSize).toBe(10);
    expect(parseEmployeeListParams({}).pageSize).toBe(10);
  });

  it("takes the first value of a repeated param and cuts long text to 100 characters", () => {
    const params = parseEmployeeListParams({ status: ["active", "inactive"], q: "x".repeat(150) });
    expect(params.status).toBe("active");
    expect(params.q).toHaveLength(100);
  });
});

describe("buildEmployeeHref", () => {
  it("is the bare path for the defaults", () => {
    expect(buildEmployeeHref(DEFAULT_EMPLOYEE_PARAMS)).toBe("/employees");
  });

  it("keeps only the values that differ from their default", () => {
    expect(
      buildEmployeeHref({ ...DEFAULT_EMPLOYEE_PARAMS, q: "santos", status: "active", page: 2, employee: GUID }),
    ).toBe(`/employees?q=santos&status=active&page=2&employee=${GUID}`);
  });

  it("is only the employee guid when an employee opens from the default list: no pageSize", () => {
    expect(buildEmployeeHref({ ...DEFAULT_EMPLOYEE_PARAMS, employee: GUID })).toBe(`/employees?employee=${GUID}`);
    expect(buildEmployeeHref({ ...DEFAULT_EMPLOYEE_PARAMS, pageSize: 50, employee: GUID })).toBe(`/employees?employee=${GUID}`);
  });
});

describe("toEmployeeApiQuery", () => {
  it("sends the page and only the filters that are set, named as the API names them", () => {
    expect(toEmployeeApiQuery(DEFAULT_EMPLOYEE_PARAMS)).toBe("page=1&pageSize=10");
    expect(
      toEmployeeApiQuery({
        ...DEFAULT_EMPLOYEE_PARAMS,
        q: "maria",
        department: "Finance",
        position: "Analyst",
        employmentStatus: "probationary",
        status: "active",
        employee: GUID,
      }),
    ).toBe("page=1&pageSize=10&search=maria&department=Finance&position=Analyst&employmentStatus=probationary&status=active");
  });
});
