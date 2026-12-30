import { MEMBER_ROLE } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError, AuthorizationError } from "@/lib/error-handler/errors";
import { requireUser } from "@/modules/authentication/actions";

export type WorkspaceRole = "VIEWER" | "EDITOR" | "ADMIN";

const roleRank: Record<WorkspaceRole, number> = {
  VIEWER: 0,
  EDITOR: 1,
  ADMIN: 2,
};

export function workspaceRoleForMember(role: MEMBER_ROLE): WorkspaceRole {
  if (role === MEMBER_ROLE.ADMIN) return "ADMIN";
  if (role === MEMBER_ROLE.MEMBER) return "EDITOR";
  return "VIEWER";
}

export async function requireWorkspaceRole(
  workspaceId: string,
  minRole: WorkspaceRole,
) {
  const user = await requireUser();
  const workspace = await db.workspace.findUnique({
    where: { id: workspaceId },
    select: {
      ownerId: true,
      members: {
        where: { userId: user.id },
        select: { role: true },
      },
    },
  });

  if (!workspace) throw new NotFoundError("Workspace not found");

  const role =
    workspace.ownerId === user.id
      ? "ADMIN"
      : workspace.members[0]
        ? workspaceRoleForMember(workspace.members[0].role)
        : null;

  if (!role) throw new NotFoundError("Workspace not found");
  if (roleRank[role] < roleRank[minRole]) {
    throw new AuthorizationError();
  }

  return { user, role };
}
