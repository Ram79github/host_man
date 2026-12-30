import { create } from "zustand";
import type { ActiveEnvironment } from "@/modules/environments/types";

export type Workspace = {
  id: string;
  name: string;
};

interface WorkspaceState {
  selectedWorkspace: Workspace | null;
  activeEnvironment: ActiveEnvironment | null;
  setSelectedWorkspace: (workspace: Workspace) => void;
  setActiveEnvironment: (environment: ActiveEnvironment | null) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  selectedWorkspace: null,
  activeEnvironment: null,
  setSelectedWorkspace: (workspace) => set((state) => ({
    selectedWorkspace: workspace,
    activeEnvironment: state.activeEnvironment?.workspaceId === workspace.id
      ? state.activeEnvironment
      : null,
  })),
  setActiveEnvironment: (environment) => set({ activeEnvironment: environment }),
}));
