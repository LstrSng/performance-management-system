import type { TemplateVersionDto } from "@pms/shared-types";
import Link from "next/link";

import { StatusBadge } from "@/components/atoms/status-badge";
import { TOUCH_LINK_CLASS } from "@/constants/table-name-link";
import { formatWorkspaceDate } from "@/utils/workspace-date";

/** The version that the address asks for, or none: a whole number from 1. */
export function parseTemplateVersion(raw: string | string[] | undefined): number | undefined {
  return typeof raw === "string" && /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : undefined;
}

interface TemplateVersionHistoryProps {
  versions: readonly TemplateVersionDto[];
  /** The details page of the template. */
  href: string;
  shownVersion?: number;
  /** The width of the box. A page with a column of its own gives `w-full`. */
  widthClass?: string;
}

/** The published versions of a template, each open to read (PRD 4.9 and 5.9). */
export function TemplateVersionHistory({ versions, href, shownVersion, widthClass = "mx-auto w-full max-w-pms-form" }: TemplateVersionHistoryProps) {
  if (versions.length === 0) return null;
  return (
    // Drawn as the section cards of the details: a head over rules, and a row for each version.
    <section aria-label="Version history" className={`min-w-0 overflow-hidden rounded-pms-card border border-border bg-card ${widthClass}`}>
      <div className="grid gap-1 border-b border-border px-4 py-5 sm:px-6 sm:py-6">
        <h2 className="text-pms-section-title">Version history</h2>
        <p className="text-pms-label text-(color:--pms-subtitle)">{versions.length === 1 ? "1 version" : `${versions.length} versions`}</p>
      </div>
      <ul className="divide-y divide-border">
        {versions.map(({ version, publishedAt, publishedByName, isCurrent }) => {
          const isShown = shownVersion === undefined ? isCurrent : shownVersion === version;
          return (
            // The link spreads over its row, as in the tables.
            <li key={version} className={`relative flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-muted/50 sm:px-6 ${isShown ? "bg-muted/50" : ""}`}>
              <div className="grid min-w-0 gap-1">
                <Link href={isCurrent ? href : `${href}?version=${version}`} aria-current={isShown ? "page" : undefined} className={`w-fit text-pms-table font-semibold ${TOUCH_LINK_CLASS}`}>
                  {`Version ${version}`}
                  {isCurrent && <span className="sr-only"> (current)</span>}
                </Link>
                <span className="text-pms-label text-(color:--pms-subtitle)">
                  {`Published ${formatWorkspaceDate(publishedAt)} by ${publishedByName ?? "Not recorded"}`}
                </span>
              </div>
              {isCurrent && (
                // Seen, not heard: the link already says it.
                <span aria-hidden="true">
                  <StatusBadge label="Current" tone="neutral" />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
