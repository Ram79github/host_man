export interface WorkspaceRequest {
  id: string;
  workspaceId: string;
  requesterId: string;
  status: "pending" | "approved" | "rejected";
}
