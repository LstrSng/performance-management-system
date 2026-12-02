import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/molecules/page-header";

import { NoticeContent, type NoticeContentProps } from "./notice-content";

const title = "Notice to Explain";

export const metadata: Metadata = { title };

export default function NoticePage({ params }: NoticeContentProps) {
  return (
    <div className="grid w-full min-w-0 gap-4 px-pms-gutter py-6">
      <PageHeader title={title} />
      <Suspense
        fallback={
          <p role="status" className="text-pms-body text-muted-foreground">
            Loading the notice.
          </p>
        }
      >
        <NoticeContent params={params} />
      </Suspense>
    </div>
  );
}
