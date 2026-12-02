import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/molecules/page-header";

import { EmployeeFileContent, type EmployeeFileContentProps } from "./employee-file-content";

const title = "202 Files";

export const metadata: Metadata = { title };

export default function EmployeeFilePage({ params }: EmployeeFileContentProps) {
  return (
    <div className="grid w-full min-w-0 gap-4 px-pms-gutter py-6">
      <PageHeader title={title} />
      <Suspense
        fallback={
          <p role="status" className="text-pms-body text-muted-foreground">
            Loading the employee file.
          </p>
        }
      >
        <EmployeeFileContent params={params} />
      </Suspense>
    </div>
  );
}
