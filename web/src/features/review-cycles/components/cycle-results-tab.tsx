"use client";

import type { ReleaseResultsRequestDto, ResultRowDto, ReviewCycleDetailDto } from "@pms/shared-types";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/molecules/confirmation-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ResultsTable } from "@/features/review-cycles/components/results-table";
import { RESULT_READERS } from "@/features/review-cycles/services/result-reader-choices";
import { formatWorkspaceDate } from "@/utils/workspace-date";

/** What each confirmation says: the effect, and that it cannot be undone (PRD 9.11). */
const CONFIRMATIONS = {
  finalize: {
    title: "Finalize this cycle?",
    description:
      "Everyone is scored from their submitted reviews and verified reports. Reviews and reports can't be changed anymore, and the cycle is marked Completed. Results aren't released yet. This can't be undone.",
    confirmLabel: "Finalize Results",
  },
  release: {
    title: "Release the results?",
    description: "The people you chose will be able to see the results. HR can always see them. This can't be undone.",
    confirmLabel: "Release Results",
  },
} as const;

export interface CycleResultsTabProps {
  cycle: ReviewCycleDetailDto;
  results: readonly ResultRowDto[];
  isPending: boolean;
  onFinalize: () => void;
  onRelease: (readers: ReleaseResultsRequestDto) => void;
}

const CARD_CLASS = "rounded-pms-card border border-border bg-card p-4";

/** Finalization and release of a cycle, as two separate actions (PRD Res-003), and its results. */
export function CycleResultsTab({ cycle, results, isPending, onFinalize, onRelease }: CycleResultsTabProps) {
  const [readers, setReaders] = useState({ employeeVisible: cycle.employeeVisible, managerVisible: cycle.managerVisible });
  const [asked, setAsked] = useState<keyof typeof CONFIRMATIONS | null>(null);
  const { state, finalizedAt, releasedAt } = cycle;

  function confirm() {
    setAsked(null);
    if (asked === "finalize") onFinalize();
    else onRelease(readers);
  }

  const action = (kind: keyof typeof CONFIRMATIONS) => (
    <Button type="button" className="min-h-pms-touch rounded-pms-control" disabled={isPending} onClick={() => setAsked(kind)}>
      {CONFIRMATIONS[kind].confirmLabel}
    </Button>
  );

  return (
    <div className="grid min-w-0 gap-4">
      {finalizedAt ? (
        <>
          {/* The release controls have their own card: the table below brings its own. */}
          <div className={`grid gap-4 ${CARD_CLASS}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-pms-body text-muted-foreground">
              {releasedAt
                ? `Released on ${formatWorkspaceDate(releasedAt)}.`
                : "Not released. Only HR administrators can read these results."}
            </p>
            {!releasedAt && action("release")}
          </div>
          {!releasedAt && (
            <fieldset className="grid gap-1 text-pms-body">
              <legend className="text-pms-label font-semibold">Who reads the results after release</legend>
              {RESULT_READERS.map(({ field, label }) => (
                <label key={field} className="flex min-h-pms-touch items-center gap-2">
                  <Checkbox
                    checked={readers[field]}
                    disabled={isPending}
                    onCheckedChange={(checked) => setReaders((current) => ({ ...current, [field]: checked === true }))}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          </div>
          <ResultsTable caption="Results of the cycle" rows={results} context="department" emptyMessage="This cycle has no result." />
        </>
      ) : (
        <div className={`grid justify-items-center gap-2 text-center ${CARD_CLASS}`}>
          <h3 className="text-pms-section-title">Results are not finalized</h3>
          <p className="max-w-pms-copy text-pms-body text-muted-foreground">
            Finalization needs every review submitted and every KPI report verified.
          </p>
          {state === "active" && action("finalize")}
        </div>
      )}
      {asked && <ConfirmationDialog open {...CONFIRMATIONS[asked]} onClose={() => setAsked(null)} onConfirm={confirm} />}
    </div>
  );
}
