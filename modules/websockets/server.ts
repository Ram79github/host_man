import type { WorkspaceEvent } from "./index";

export function createWorkspaceEvent(event: {
  type: WorkspaceEvent["type"];
  [key: string]: unknown;
}) {
  return JSON.stringify(event);
}
