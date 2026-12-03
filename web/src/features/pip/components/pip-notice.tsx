import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export type PipNoticeKind = "signed_out" | "forbidden" | "not_found" | "unavailable";

/** The notice of a read that stopped a PIP page. A raw error never reaches this text. */
const NOTICES = {
  signed_out: { title: "Session ended", description: "Log in again to see your improvement plans." },
  forbidden: { title: "No access", description: "You may not see this plan. Ask your HR administrator if you need access." },
  not_found: { title: "Not found", description: "This plan does not exist, or you may not see it." },
  unavailable: { title: "PIP is unavailable", description: "We could not load the plans. Reload the page, or try again in a few minutes." },
} as const;

export function PipNotice({ kind }: { kind: PipNoticeKind }) {
  const { title, description } = NOTICES[kind];
  return (
    <Alert variant="destructive" role="alert">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
