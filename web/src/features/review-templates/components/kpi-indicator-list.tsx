import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { fieldMessages } from "@/features/review-templates/components/kpi-field-messages";
import { KpiIndicatorPanel } from "@/features/review-templates/components/kpi-indicator-panel";
import type {
  Indicator,
  KpiGoalTemplate,
} from "@/features/review-templates/services/kpi-goal-template-model";
import {
  ADD_INDICATOR_ID,
  totalWeightOf,
} from "@/features/review-templates/services/kpi-template-errors";

interface KpiIndicatorListProps {
  template: KpiGoalTemplate;
  isPreview: boolean;
  /** The indicators a published template already has: their unit and direction are fixed. */
  lockedIds: ReadonlySet<string>;
  messages: Readonly<Record<string, string>>;
  onChange: (id: string, changes: Partial<Indicator>) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

/** The indicators of the template, one panel each, with the way to add one and the total of the weights. */
export function KpiIndicatorList({
  template,
  isPreview,
  lockedIds,
  messages,
  onChange,
  onRemove,
  onAdd,
}: KpiIndicatorListProps) {
  const { invalidProps, inlineError } = fieldMessages(messages);
  const totalWeight = totalWeightOf(template);

  const addButton = (
    <Button
      id={ADD_INDICATOR_ID}
      {...invalidProps(ADD_INDICATOR_ID)}
      type="button"
      variant="outline"
      className="min-h-pms-touch justify-self-start"
      onClick={onAdd}
    >
      Add indicator
    </Button>
  );

  return (
    <section
      aria-labelledby="indicators-heading"
      className="grid min-w-0 gap-5 border-t border-border pt-5"
    >
      <div className="grid gap-1">
        <h2 id="indicators-heading" className="text-pms-section-title">
          Performance Indicators
        </h2>

        <p className="text-pms-body text-muted-foreground">
          Weights total 100%. Each indicator defines its direction and
          scoring criteria on a five-point scale.
        </p>
      </div>
      {template.indicators.map((indicator, index) => (
        <KpiIndicatorPanel
          key={indicator.id}
          indicator={indicator}
          index={index}
          isPreview={isPreview}
          isLocked={lockedIds.has(indicator.id)}
          messages={messages}
          onChange={(changes) => onChange(indicator.id, changes)}
          onRemove={() => onRemove(indicator.id)}
        />
      ))}
      {template.indicators.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No indicators yet</EmptyTitle>
            <EmptyDescription>
              Each indicator defines a measurable outcome, its target, and
              its share of the total weight.
            </EmptyDescription>
          </EmptyHeader>
          {!isPreview && (
            <EmptyContent>
              {inlineError(ADD_INDICATOR_ID)}
              {addButton}
            </EmptyContent>
          )}
        </Empty>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-4">
        {!isPreview && template.indicators.length > 0 && addButton}
        <div className="grid gap-1">
          <p
            id="total-weight"
            tabIndex={-1}
            aria-describedby={
              messages["total-weight"] ? "total-weight-error" : undefined
            }
            className="text-pms-label tabular-nums"
          >
            Total weight:{" "}
            {Number.isFinite(totalWeight)
              ? Number(totalWeight.toFixed(2))
              : "—"}
            % of 100%
          </p>
          {inlineError("total-weight")}
        </div>
      </div>
    </section>
  );
}
