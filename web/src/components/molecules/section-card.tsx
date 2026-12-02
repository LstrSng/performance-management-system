import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Card } from "@/components/ui/card";

interface SectionCardProps {
  title: string;
  icon: LucideIcon;
  /** One line under the title. */
  description?: string;
  /** What stands at the end of the header. */
  action?: ReactNode;
  /** A rule between the header and the body, from edge to edge. */
  hasDivider?: boolean;
  children: ReactNode;
}

/** A card of a detail page: an icon and a title over its body. */
export function SectionCard({ title, icon: Icon, description, action, hasDivider = true, children }: SectionCardProps) {
  const headingId = useId();
  return (
    <Card role="region" aria-labelledby={headingId} className="min-w-0 gap-0 rounded-pms-card border border-border py-0 ring-0">
      <div
        data-slot="section-card-header"
        className={`flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 ${hasDivider ? "border-b border-border" : ""}`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="grid min-w-0 gap-1">
            <h2 id={headingId} className="text-pms-card-title wrap-break-word">
              {title}
            </h2>
            {description && <p className="text-pms-table text-(color:--pms-subtitle)">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className={`grid min-w-0 gap-4 p-4 sm:p-6 ${hasDivider ? "" : "pt-0 sm:pt-0"}`}>{children}</div>
    </Card>
  );
}
