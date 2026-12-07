import Link from "next/link";
import type { ReactNode } from "react";

import { ListingPageTemplate } from "@/components/templates/listing-page-template";
import { buttonVariants } from "@/components/ui/button";

/**
 * The heading, the line under it, and the action of All Reviews. The page and its loading state
 * both stand in this frame, so the header never moves when the list arrives.
 */
export function ReviewsPageFrame({ children }: { children: ReactNode }) {
  return (
    <ListingPageTemplate
      title="Reviews"
      description="View, complete, and manage employee performance evaluations."
      hasTabs
      actions={
        <Link href="/reviews/results" className={buttonVariants({ className: "min-h-pms-touch rounded-pms-control" })}>
          View Results
        </Link>
      }
    >
      {children}
    </ListingPageTemplate>
  );
}
