import type { Metadata } from "next";
import { Suspense } from "react";

import { ListingPageTemplate } from "@/components/templates/listing-page-template";

import { PipContent } from "./pip-content";

const title = "PIP";

export const metadata: Metadata = { title };

export default function PipPage() {
  return (
    <ListingPageTemplate title={title} description="Performance improvement plans.">
      <Suspense
        fallback={
          <p role="status" className="text-pms-body text-muted-foreground">
            Loading the plans.
          </p>
        }
      >
        <PipContent />
      </Suspense>
    </ListingPageTemplate>
  );
}
