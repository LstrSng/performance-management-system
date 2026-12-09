import { describe, expect, it } from "vitest";

import {
  DEFAULT_TEAM_PARAMS,
  buildTeamHref,
  parseTeamListParams,
  toTeamApiQuery,
} from "@/features/employees/services/employee-team-params";

describe("employee team params", () => {
  it("reads the filters and the page from the URL, and no employee (My Team has no modal)", () => {
    expect(
      parseTeamListParams(
        {
          q: " maria ",
          department: "Finance",
          position: "Analyst",
          assignmentStatus: "pending",
          page: "2",
          employee: "g",
        },
        20,
      ),
    ).toEqual({
      q: "maria",
      department: "Finance",
      position: "Analyst",
      assignmentStatus: "pending",
      page: 2,
      pageSize: 20,
    });
  });

  it.each(["blocked", "cancelled", "x"])(
    "treats assignment status %s as All",
    (assignmentStatus) => {
      expect(parseTeamListParams({ assignmentStatus }).assignmentStatus).toBe(
        "all",
      );
    },
  );

  it("falls back to page 1 and the default page size", () => {
    expect(parseTeamListParams({ page: "0" })).toEqual(DEFAULT_TEAM_PARAMS);
  });

  it("builds a /my-team URL that leaves the defaults out", () => {
    expect(buildTeamHref(DEFAULT_TEAM_PARAMS)).toBe("/my-team");
    expect(
      buildTeamHref({
        ...DEFAULT_TEAM_PARAMS,
        q: "maria",
        department: "Finance",
        assignmentStatus: "applied",
        page: 3,
      }),
    ).toBe(
      "/my-team?q=maria&department=Finance&assignmentStatus=applied&page=3",
    );
  });

  it("sends only the filters that are set to GET /employees", () => {
    expect(toTeamApiQuery(DEFAULT_TEAM_PARAMS)).toBe("page=1&pageSize=10");
    expect(
      toTeamApiQuery({
        ...DEFAULT_TEAM_PARAMS,
        q: "maria",
        position: "Analyst",
        assignmentStatus: "pending",
      }),
    ).toBe(
      "page=1&pageSize=10&search=maria&position=Analyst&assignmentStatus=pending",
    );
  });
});
