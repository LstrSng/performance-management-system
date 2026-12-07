"use client";

import { createContext, useContext } from "react";

import type { WorkspaceRole } from "@/types/role";

const WorkspaceRoleContext = createContext<WorkspaceRole | null>(null);

/** The workspace layout gives the role of the account here, so a loading state can hold the places that the role shows. */
export const WorkspaceRoleProvider = WorkspaceRoleContext.Provider;

/** The role of the signed-in account, or null outside the workspace. It chooses a shape, never an access. */
export function useWorkspaceRole(): WorkspaceRole | null {
  return useContext(WorkspaceRoleContext);
}
