import type { ReactNode } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TOUCH_LINK_CLASS } from "@/constants/table-name-link";
import type { PersonSummary } from "@/types/person";

/** A link in the name slot: it stays on its line, close to the subtitle. */
export const PERSON_LINK_CLASS = `${TOUCH_LINK_CLASS} justify-self-start font-semibold text-primary`;

interface PersonCellProps extends Omit<PersonSummary, "id"> {
  size?: "sm" | "default" | "lg";
  /** Shown in place of the plain name, for example a link. The initials still come from the name. */
  nameSlot?: ReactNode;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function PersonCell({
  name,
  subtitle,
  avatarUrl,
  size = "default",
  nameSlot,
}: PersonCellProps) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar size={size}>
        {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
        <AvatarFallback aria-hidden="true">{initialsOf(name)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 sm:min-w-40">
        {/* A given slot is not truncated: that would cut the focus outline of a link. */}
        {nameSlot ?? <span className="truncate text-pms-table font-semibold">{name}</span>}
        {subtitle && (
          <span className="truncate text-pms-label text-muted-foreground">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
