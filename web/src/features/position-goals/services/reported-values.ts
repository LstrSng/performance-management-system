import type { AccomplishmentDetailDto } from "@pms/shared-types";

/** The API sends no value and no remark of a draft or a returned report to anyone but its employee. */
export function showsReportedValues({ actuals, status }: Pick<AccomplishmentDetailDto, "actuals" | "status">): boolean {
  return actuals.length > 0 || status === "submitted" || status === "verified";
}
