import { TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** The reads that stop the page: no data and no way to show it. */
export type EmployeeNoticeKind = "signed_out" | "forbidden" | "unavailable" | "not_manager";

const NOTICES = {
  signed_out: { title: "Session ended", description: "Log in again to see employees." },
  forbidden: { title: "Access required", description: "Your account cannot open employee records." },
  not_manager: {
    title: "Managers only",
    description: "My Team lists the employees who report to you. Your account has no team here.",
  },
  unavailable: {
    title: "Employees are unavailable",
    description: "We could not load employees. Reload the page, or try again in a few minutes.",
  },
} as const satisfies Record<EmployeeNoticeKind, { title: string; description: string }>;

export function EmployeeNotice({ kind }: { kind: EmployeeNoticeKind }) {
  const { title, description } = NOTICES[kind];
  return (
    <Alert variant="destructive" role="alert">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
