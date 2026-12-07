import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ListingPageTemplate } from "@/components/templates/listing-page-template";
import { getCurrentUser } from "@/features/auth/services/current-user";
import { EmployeeCreateAction } from "@/features/employees/components/employee-create-action";
import { EmployeeListing } from "@/features/employees/components/employee-listing";
import { EmployeeNotice } from "@/features/employees/components/employee-notice";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import { EmployeeViewDialog } from "@/features/employees/components/employee-view-dialog";
import {
  EMPLOYEE_PAGE_SIZE_COOKIE,
  buildEmployeeHref,
  parseEmployeeListParams,
} from "@/features/employees/services/employee-list-params";
import { getEmployee, getEmployees } from "@/features/employees/services/employee-reader";
import { getLookups } from "@/features/lookups/services/lookup-reader";
import { EMPTY_LOOKUPS } from "@/features/lookups/services/lookup-types";

const title = "Employees";

export const metadata: Metadata = { title };

interface EmployeesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function Employees({ searchParams }: EmployeesPageProps) {
  const params = parseEmployeeListParams(await searchParams, (await cookies()).get(EMPLOYEE_PAGE_SIZE_COOKIE)?.value);
    const [result, detail, user] = await Promise.all([
    getEmployees(params),
    params.employee ? getEmployee(params.employee) : null,
    getCurrentUser(),
  ]);
  // Only an admin may query the lookups (backend guard), so nobody else asks.
  const isAdmin = user?.role === "ADMIN";
  const lookups = isAdmin ? await getLookups() : EMPTY_LOOKUPS;

  if (result.kind !== "ok") {
    return <EmployeeNotice kind={result.kind === "not_found" ? "unavailable" : result.kind} />;
  }
  if (result.data.total > 0 && params.page > result.data.pageCount) {
    redirect(buildEmployeeHref({ ...params, page: result.data.pageCount }));
  }

  return (
    <>
      <EmployeeListing result={result.data} params={params} lookups={isAdmin ? lookups : undefined} />
      {detail && (
        <EmployeeViewDialog
          // The guid only: after a save the same modal stays open with the new values, no close and reopen.
          key={detail.kind === "ok" ? detail.data.guid : params.employee}
          employee={detail.kind === "ok" ? detail.data : detail.kind === "not_found" ? "not_found" : "unavailable"}
          canEdit={isAdmin}
          lookups={lookups}
          closeHref={buildEmployeeHref({ ...params, employee: "" })}
        />
      )}
    </>
  );
}

export default function EmployeesPage({ searchParams }: EmployeesPageProps) {
  return (
    <ListingPageTemplate
      title={title}
      description="Employee records of the company."
      actions={
        <Suspense fallback={null}>
          <EmployeeCreateAction />
        </Suspense>
      }
    >
      <Suspense fallback={<EmployeeTable employees={[]} viewHref={() => ""} isLoading />}>
        <Employees searchParams={searchParams} />
      </Suspense>
    </ListingPageTemplate>
  );
}
