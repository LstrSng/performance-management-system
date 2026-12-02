import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** One box around a table and its pager. Search and filters stay above it. */
export function TableCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <Card className="min-w-0 gap-0 rounded-pms-card border border-border py-0 ring-0">
      {children}
      {footer && <div className="border-t border-border px-5 py-3">{footer}</div>}
    </Card>
  );
}
