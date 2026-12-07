import type { AccomplishmentDetailDto } from "@pms/shared-types";

import { IndicatorTable } from "@/features/position-goals/components/indicator-table";
import { showsReportedValues } from "@/features/position-goals/services/reported-values";

/** The report as words, for a caller who cannot change it. */
export function AccomplishmentValues({ detail }: { detail: AccomplishmentDetailDto }) {
  const hasRemarks = showsReportedValues(detail);

  return (
    <section aria-label="Reported values" className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4">
      <IndicatorTable detail={detail} />
      {hasRemarks && (
        <div className="grid gap-1">
          <h2 className="text-pms-label font-semibold">Remarks</h2>
          <p className="max-w-pms-copy text-pms-body whitespace-pre-wrap">{detail.remarks || "None"}</p>
        </div>
      )}
    </section>
  );
}
