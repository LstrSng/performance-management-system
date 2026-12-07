import { EyeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

interface TemplateEditorActionsProps {
  isPreview: boolean;
  isPublished: boolean;
  isPending: boolean;
  onPreview: (isPreview: boolean) => void;
  onSave: (intent: "draft" | "publish" | "update") => void;
}

/** The buttons of the header of a template builder: Back to Builder in a preview, or Preview and the save buttons. */
export function TemplateEditorActions({
  isPreview,
  isPublished,
  isPending,
  onPreview,
  onSave,
}: TemplateEditorActionsProps) {
  if (isPreview) {
    return (
      <Button
        type="button"
        variant="outline"
        className="min-h-pms-touch"
        onClick={() => onPreview(false)}
      >
        Back to Builder
      </Button>
    );
  }
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="min-h-pms-touch"
        onClick={() => onPreview(true)}
      >
        <EyeIcon aria-hidden="true" data-icon="inline-start" />
        Preview
      </Button>
      {!isPublished && (
        <Button
          type="button"
          variant="outline"
          className="min-h-pms-touch"
          disabled={isPending}
          onClick={() => onSave("draft")}
        >
          Save as Draft
        </Button>
      )}
      <Button
        type="button"
        className="min-h-pms-touch"
        disabled={isPending}
        onClick={() => onSave(isPublished ? "update" : "publish")}
      >
        {isPublished ? "Update Template" : "Publish Template"}
      </Button>
    </>
  );
}
