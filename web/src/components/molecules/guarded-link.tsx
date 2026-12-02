"use client";

import Link from "next/link";
import {
  createContext,
  useContext,
  type ComponentProps,
  type MouseEvent,
} from "react";

/** Takes over a move away from the page, to ask first. Answers true when it did. */
type LeaveGuard = (href: string) => boolean;

const LeaveGuardContext = createContext<LeaveGuard | null>(null);

/** A form with unsaved work provides its question here, and every `GuardedLink` below it asks it. */
export const LeaveGuardProvider = LeaveGuardContext.Provider;

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

/** A link that waits for the question of the form around it. A click that opens a new tab skips it. */
export function GuardedLink({
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const guard = useContext(LeaveGuardContext);
  return (
    <Link
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && isPlainClick(event) && guard?.(href))
          event.preventDefault();
      }}
      {...props}
    />
  );
}
