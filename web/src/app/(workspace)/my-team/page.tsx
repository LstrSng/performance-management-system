import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { TableCard } from "@/components/molecules/table-card";
import { ListingPageTemplate } from "@/components/templates/listing-page-template";
import { PAGE_SIZE_OPTIONS } from "@/constants/page-size";
import { getCurrentUser } from "@/features/auth/services/current-user";
import { EmployeeNotice } from "@/features/employees/components/employee-notice";
import { EmployeeTeamListing } from "@/features/employees/components/employee-team-listing";
import { EmployeeTeamTable } from "@/features/employees/components/employee-team-table";
import { getEmployees } from "@/features/employees/services/employee-reader";
import {
  buildTeamHref,
  parseTeamListParams,
  toTeamApiQuery,
} from "@/features/employees/services/employee-team-params";
import { getLookups } from "@/features/lookups/services/lookup-reader";
import { getPageSize } from "@/services/page-size-preference";

const title = "My Team";

export const metadata: Metadata = { title };

interface MyTeamPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function MyTeam({ searchParams }: MyTeamPageProps) {
  const [params, user] = await Promise.all([
    getPageSize(PAGE_SIZE_OPTIONS, PAGE_SIZE_OPTIONS[0]).then(
      async (pageSize) => parseTeamListParams(await searchParams, pageSize),
    ),
    getCurrentUser(),
  ]);
  if (!user) return <EmployeeNotice kind="signed_out" />;
  if (user.role === "USER") return <EmployeeNotice kind="forbidden" />;
  // GET /employees gives an admin the whole company, so only a manager reads it here.
  if (user.role !== "MANAGER") return <EmployeeNotice kind="not_manager" />;

  const [result, lookups] = await Promise.all([
    getEmployees(toTeamApiQuery(params)),
    getLookups(),
  ]);

  if (result.kind !== "ok") {
    return (
      <EmployeeNotice
        kind={result.kind === "not_found" ? "unavailable" : result.kind}
      />
    );
  }
  if (result.data.total > 0 && params.page > result.data.pageCount) {
    redirect(buildTeamHref({ ...params, page: result.data.pageCount }));
  }

  return (
    <EmployeeTeamListing
      result={result.data}
      params={params}
      lookups={lookups}
    />
  );
}

export default function MyTeamPage({ searchParams }: MyTeamPageProps) {
  return (
    <ListingPageTemplate
      title={title}
      description="Employees who report to you."
    >
      <Suspense
        fallback={
          <TableCard>
            <EmployeeTeamTable employees={[]} isLoading />
          </TableCard>
        }
      >
        <MyTeam searchParams={searchParams} />
      </Suspense>
    </ListingPageTemplate>
  );
}
