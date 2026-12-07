import { SavedToast } from "@/components/molecules/saved-toast";

const SAVED = {
  draft: {
    type: "success",
    title: "Successfully Saved!",
    description: "The template has been successfully saved as a draft.",
  },
  published: {
    type: "success",
    title: "Successfully Published!",
    description: "The template has been successfully published.",
  },
  updated: {
    type: "success",
    title: "Successfully Updated!",
    description: "The template has been successfully updated. Cycles that already use it keep their version.",
  },
  publish_failed: {
    type: "error",
    title: "Saved as a draft, not published",
    description: "The template was saved, but publishing it failed. It stays a draft.",
  },
} as const;

/** What happened to the template the user just saved. `saved` is the `?saved=` flag. */
export function GoalTemplateSavedNotice({
  saved,
}: {
  saved: string | string[] | undefined;
}) {
  // `in` would also accept inherited keys such as "toString".
  if (typeof saved !== "string" || !Object.hasOwn(SAVED, saved)) return null;

  return <SavedToast flag={saved} {...SAVED[saved as keyof typeof SAVED]} />;
}
