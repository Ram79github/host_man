export interface Invite {
  id: string;
  token: string;
  workspaceId: string;
  email: string;
  expiresAt: Date;
}

export type WorkspaceInviteStatus =
  | "invalid"
  | "expired"
  | "already-member"
  | "valid"
  | "accepted";

export type WorkspaceInvitePreview = {
  status: Exclude<WorkspaceInviteStatus, "accepted">;
  isAuthenticated: boolean;
  workspaceName?: string;
};

export type WorkspaceInviteResult = {
  status: Exclude<WorkspaceInviteStatus, "valid">;
  workspaceName?: string;
};
