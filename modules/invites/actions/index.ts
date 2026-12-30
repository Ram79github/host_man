"use server"

import {db} from "@/lib/db"
import { currentUser, requireUser } from "@/modules/authentication/actions"
import { MEMBER_ROLE } from "@prisma/client"
import { randomBytes } from "crypto"
import { requireWorkspaceRole, workspaceRoleForMember } from "@/modules/workspace/actions/access"
import { env } from "@/lib/env"
import type { WorkspaceInvitePreview, WorkspaceInviteResult } from "@/modules/invites"

export const generateWorkspaceInvite = async (workspaceId: string) => {
  const { user } = await requireWorkspaceRole(workspaceId, "ADMIN")
  const token = randomBytes(16).toString("hex")
  const invite = await db.workspaceInvite.create({
    data: {
      workspaceId,
      token,
      createdById: user.id,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), 
    }
  })

  return new URL(`/invite/${invite.token}`, env.NEXT_PUBLIC_APP_URL).toString()
}

async function findInvite(token: string) {
  return db.workspaceInvite.findUnique({
    where: { token },
    select: {
      id: true,
      workspaceId: true,
      expiresAt: true,
      workspace: {
        select: {
          name: true,
          ownerId: true,
        },
      },
    },
  });
}

async function isWorkspaceMember(userId: string, workspaceId: string, ownerId: string) {
  if (userId === ownerId) return true;
  const member = await db.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { id: true },
  });
  return Boolean(member);
}

export const getWorkspaceInvitePreview = async (token: string): Promise<WorkspaceInvitePreview> => {
  const [user, invite] = await Promise.all([currentUser(), findInvite(token)]);
  if (!invite) return { status: "invalid", isAuthenticated: Boolean(user) };
  if (!invite.expiresAt || invite.expiresAt <= new Date()) {
    return {
      status: "expired",
      isAuthenticated: Boolean(user),
      workspaceName: invite.workspace.name,
    };
  }
  if (user && await isWorkspaceMember(user.id, invite.workspaceId, invite.workspace.ownerId)) {
    return {
      status: "already-member",
      isAuthenticated: true,
      workspaceName: invite.workspace.name,
    };
  }
  return {
    status: "valid",
    isAuthenticated: Boolean(user),
    workspaceName: invite.workspace.name,
  };
};

export const acceptWorkspaceInvite = async (token: string): Promise<WorkspaceInviteResult> => {
  const user = await requireUser();
  const invite = await findInvite(token);
  if (!invite) return { status: "invalid" };
  if (!invite.expiresAt || invite.expiresAt <= new Date()) return { status: "expired" };
  if (await isWorkspaceMember(user.id, invite.workspaceId, invite.workspace.ownerId)) {
    return { status: "already-member", workspaceName: invite.workspace.name };
  }

  try {
    await db.workspaceMember.create({
      data: {
        userId: user.id,
        workspaceId: invite.workspaceId,
        role: MEMBER_ROLE.VIEWER,
      },
    });
  } catch (error) {
    if (
      typeof error === "object"
      && error !== null
      && "code" in error
      && error.code === "P2002"
    ) {
      return { status: "already-member", workspaceName: invite.workspace.name };
    }
    throw error;
  }

  await db.workspaceInvite.deleteMany({ where: { id: invite.id } });

  return { status: "accepted", workspaceName: invite.workspace.name };
};

export const getAllWorkspaceMembers = async (workspaceId: string) => {
  await requireWorkspaceRole(workspaceId, "VIEWER")
  const members = await db.workspaceMember.findMany({
    where: { workspaceId },
    select: {
      role: true,
      user: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });

  return members.map(({ role, user }) => ({
    id: user.id,
    name: user.name,
    image: user.image,
    role: workspaceRoleForMember(role),
  }))
};