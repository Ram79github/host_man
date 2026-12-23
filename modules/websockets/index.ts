export type WorkspaceEvent =
  | { type: "workspace.updated"; workspaceId: string }
  | { type: "request.updated"; requestId: string }
  | { type: "invite.accepted"; inviteId: string };
