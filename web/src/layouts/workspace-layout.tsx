"use client";

import { Bell } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { startTransition, useEffect, useState } from "react";
import { useStore } from "zustand";
import { Button } from "@/components/ui/button";
import { markWorkspaceShown } from "@/utils/signed-in-document";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/features/auth/services/sign-out";
import { useIsMobile } from "@/hooks/use-mobile";
import { WorkspaceRoleProvider } from "@/hooks/use-workspace-role";
import { WorkspaceAccountMenu } from "@/layouts/workspace-account-menu";
import { WorkspaceClock } from "@/layouts/workspace-clock";
import { WorkspaceSidebar } from "@/layouts/workspace-sidebar";
import { createWorkspaceStore } from "@/stores/workspace-store";
import type { WorkspaceRole } from "@/types/role";

function WorkspaceSidebarTrigger() {
  const { isMobile, open } = useSidebar();
  const desktopLabel = open ? "Collapse sidebar" : "Expand sidebar";

  return (
    <SidebarTrigger
      aria-label={isMobile ? "Open navigation" : desktopLabel}
      variant="plain"
      size="icon"
      className="col-start-1 row-start-1 min-h-pms-touch min-w-pms-touch shrink-0"
    />
  );
}

interface WorkspaceLayoutProps {
  children: ReactNode;
  role: WorkspaceRole;
  departmentName: string;
  companyName?: string | null;
  accountName: string;
  firstName: string;
  accountEmail?: string | null;
  /** True while the session data loads: the header shows skeletons. */
  isLoading?: boolean;
}

export function WorkspaceLayout({
  children,
  role,
  departmentName,
  companyName,
  accountName,
  firstName,
  accountEmail,
  isLoading = false,
}: WorkspaceLayoutProps) {
  useEffect(() => markWorkspaceShown(), []);
  const departmentLabel = departmentName.trim().replace(/\s+Department$/i, "");
  const isMobile = useIsMobile();
  const [store] = useState(createWorkspaceStore);
  const isSidebarOpen = useStore(store, (state) => state.isSidebarOpen);
  const setSidebarOpen = useStore(store, (state) => state.setSidebarOpen);
  const accountMenuProps = {
    name: accountName,
    firstName,
    email: accountEmail,
    onLogout: () => startTransition(signOut),
  };

  return (
    <SidebarProvider
      className="h-dvh"
      enableKeyboardShortcut={false}
      style={{ "--sidebar-width": "var(--pms-sidebar-width)" } as CSSProperties}
      open={isSidebarOpen}
      onOpenChange={setSidebarOpen}
    >
      <WorkspaceSidebar
        role={role}
        companyName={companyName}
        mobileAccountMenu={
          <WorkspaceAccountMenu {...accountMenuProps} placement="sidebar" />
        }
      />
      <SidebarInset className="min-w-0">
        <header className="grid min-h-pms-header shrink-0 grid-cols-[var(--spacing-pms-touch)_minmax(0,1fr)_var(--spacing-pms-touch)] items-center gap-2 border-b bg-background px-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:min-w-0 lg:items-center lg:gap-2">
            <WorkspaceSidebarTrigger />
            {isLoading ? (
              <div className="col-start-2 row-start-1 flex justify-center">
                <Skeleton aria-hidden="true" className="h-[1lh] w-40 text-pms-label" />
              </div>
            ) : (
              <span className="col-start-2 row-start-1 min-w-0 wrap-break-word text-center text-pms-label font-semibold lg:text-start">
                {departmentLabel} Department
              </span>
            )}
          </div>
          <WorkspaceClock />
          <div className="col-start-3 row-start-1 flex items-center justify-end gap-1">
            <Popover>
              <PopoverTrigger
                aria-label="Notifications"
                render={
                  <Button
                    type="button"
                    variant="plain"
                    size="icon"
                    className="min-h-pms-touch min-w-pms-touch"
                  />
                }
              >
                <Bell aria-hidden="true" className="size-pms-icon-control" />
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="max-w-(--available-width) rounded-pms-overlay p-3"
              >
                <PopoverTitle className="text-pms-section-title">
                  Notifications
                </PopoverTitle>
                <p className="text-pms-label text-muted-foreground">
                  Notifications will appear here once connected.
                </p>
              </PopoverContent>
            </Popover>
            {!isMobile && (
              <div className="hidden lg:block">
                {isLoading ? (
                  <div
                    aria-hidden="true"
                    className="flex min-h-pms-touch items-center gap-2 px-2"
                  >
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-[1lh] w-24 text-pms-label" />
                  </div>
                ) : (
                  <WorkspaceAccountMenu {...accountMenuProps} />
                )}
              </div>
            )}
          </div>
        </header>
        <div id="workspace-content" className="relative min-h-0 flex-1 overflow-y-auto">
          <WorkspaceRoleProvider value={role}>{children}</WorkspaceRoleProvider>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
