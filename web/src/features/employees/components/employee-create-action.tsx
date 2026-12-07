import { getCurrentUser } from "@/features/auth/services/current-user";
import { EmployeeCreateDialog } from "@/features/employees/components/employee-create-dialog";
import { getLookups } from "@/features/lookups/services/lookup-reader";

/**
 * The Create Employee button, for administrators. It is a convenience: the
 * backend still refuses the route to anyone else. The manager is chosen on
 */
export async function EmployeeCreateAction() {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return null;

  return <EmployeeCreateDialog lookups={await getLookups()} />;
}
