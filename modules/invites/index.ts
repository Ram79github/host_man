export interface Invite {
  id: string;
  token: string;
  workspaceId: string;
  email: string;
  expiresAt: Date;
}
