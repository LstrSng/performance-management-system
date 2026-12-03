import { getCurrentUser } from "@/features/auth/services/current-user";
import { EnrollPlanForm } from "@/features/pip/components/enroll-plan-form";
import { PipNotice } from "@/features/pip/components/pip-notice";
import { PlanList } from "@/features/pip/components/plan-list";
import { enrollPlan } from "@/features/pip/services/pip-actions";
import { getPlans, getScopedEmployees } from "@/features/pip/services/pip-reader";

/**
 * The body of PIP. An employee reads their own plans; HR and managers read the plans of their
 * scope, named from the masterlist that the API scopes the same way, and enroll from it.
 */
export async function PipContent() {
  const [user, plans] = await Promise.all([getCurrentUser(), getPlans()]);
  if (plans.kind !== "ok") return <PipNotice kind={plans.kind} />;

  if (user?.role !== "ADMIN" && user?.role !== "MANAGER") {
    return (
      <section className="grid min-w-0 gap-4" aria-labelledby="my-plans">
        <h2 id="my-plans" className="text-pms-section-title">
          My Plans
        </h2>
        <PlanList plans={plans.data} />
      </section>
    );
  }

  // A manager with no team gets 403 here: the list still shows, with no names and no enrollment.
  const employees = await getScopedEmployees();
  const people = employees.kind === "ok" ? employees.data : [];
  const names = new Map(people.map((person) => [person.employeeId, `${person.firstName} ${person.lastName}`]));
  // The API refuses an inactive employee and the caller's own plan: the form does not offer them.
  const enrollable = people
    .filter((person) => person.status === "active" && person.code !== user.employeeCode)
    .map((person) => ({ employeeId: person.employeeId, name: `${person.firstName} ${person.lastName}` }));
  return (
    <div className="grid min-w-0 gap-pms-section">
      <PlanList plans={plans.data} names={names} />
      {enrollable.length > 0 && (
        <section className="grid gap-4 rounded-pms-card border border-border bg-card p-4" aria-labelledby="enroll-employee">
          <h2 id="enroll-employee" className="text-pms-section-title">
            Enroll an Employee
          </h2>
          <EnrollPlanForm employees={enrollable} onEnroll={enrollPlan} />
        </section>
      )}
    </div>
  );
}
