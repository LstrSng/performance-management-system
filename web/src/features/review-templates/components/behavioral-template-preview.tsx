import { ChevronLeftIcon } from "lucide-react";

import { PageHeader } from "@/components/molecules/page-header";
import { PinnedBody } from "@/components/molecules/pinned-body";
import { BehavioralTemplateDetailsBody } from "@/features/review-templates/components/behavioral-template-details-body";
import type { BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";

/** The form as a respondent sees it, with its header in place. Nothing is saved from here. */
export function BehavioralTemplatePreview({ template, onBack }: { template: BehavioralTemplate; onBack: () => void }) {
  return (
    <div className="grid w-full min-w-0 gap-6 px-pms-gutter py-6 pinned:flex pinned:h-full pinned:flex-col pinned:gap-4 pinned:pb-0">
      <div data-slot="record-header" className="grid min-w-0 gap-1">
        <button
          type="button"
          className="inline-flex min-h-pms-touch w-fit items-center gap-1 rounded-pms-control text-pms-label text-primary"
          onClick={onBack}
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          Back to Builder
        </button>
        <PageHeader
          title="Behavioral Assessment Template Preview"
          description="Preview how the questionnaire will appear to respondents."
        />
      </div>
      <PinnedBody label="Template preview">
        <div className="mx-auto w-full min-w-0 max-w-pms-detail pinned:pt-4">
          {/* As in the design, the preview counts the questions straight through. */}
          <BehavioralTemplateDetailsBody template={template} isNumberedThrough />
        </div>
      </PinnedBody>
    </div>
  );
}
