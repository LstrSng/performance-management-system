import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export type FilesNoticeKind = "signed_out" | "forbidden" | "not_found" | "unavailable";

/** The notice of a read that stopped a 202 Files page. A raw error never reaches this text. */
const NOTICES = {
  signed_out: { title: "Session ended", description: "Log in again to see 202 Files." },
  forbidden: {
    title: "No access",
    description: "Only HR and managers of a team read these files. Ask your HR administrator if you need access.",
  },
  not_found: { title: "Not found", description: "This record does not exist, or you may not see it." },
  unavailable: { title: "202 Files are unavailable", description: "We could not load the files. Reload the page, or try again in a few minutes." },
} as const;

export function FilesNotice({ kind }: { kind: FilesNoticeKind }) {
  const { title, description } = NOTICES[kind];
  return (
    <Alert variant="destructive" role="alert">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
