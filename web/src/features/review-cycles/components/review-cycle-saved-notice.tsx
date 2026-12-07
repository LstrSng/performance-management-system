import { SavedToast } from "@/components/molecules/saved-toast";

const SAVED = {
  draft: {
    title: "Successfully Saved!",
    description: "The review cycle has been successfully saved as a draft.",
  },
  updated: {
    title: "Successfully Updated!",
    description: "The review cycle has been successfully updated.",
  },
  launched: {
    title: "Successfully Launched!",
    description: "The review cycle has been successfully launched.",
  },
  scheduled: {
    title: "Successfully Scheduled!",
    description: "The review cycle has been successfully scheduled.",
  },
  cancelled: {
    title: "Successfully Cancelled!",
    description: "The review cycle has been successfully cancelled.",
  },
} as const;

/** What happened to the cycle the user just saved. `saved` is the `?saved=` flag of the register. */
export function ReviewCycleSavedNotice({ saved }: { saved: string | string[] | undefined }) {
  // `in` would also accept inherited keys such as "toString".
  if (typeof saved !== "string" || !Object.hasOwn(SAVED, saved)) return null;

  return <SavedToast flag={saved} type="success" {...SAVED[saved as keyof typeof SAVED]} />;
}
