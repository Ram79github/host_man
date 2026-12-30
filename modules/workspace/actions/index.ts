"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/modules/authentication/actions";
import { MEMBER_ROLE } from "@prisma/client";
import { toAppError } from "@/lib/error-handler/errors";
import { requireWorkspaceRole } from "./access";

export const initializeWorkspace = async () => {
  const user = await requireUser();

  try {
    let workspace = await db.workspace.findFirst({
      where: {
        ownerId: user.id,
        name: "Personal Workspace",
      },
      include: { members: true },
    });

    if (!workspace) {
      workspace = await db.workspace.create({
        data: {
        name: "Personal Workspace",
        description: "Default workspace for personal use",
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: MEMBER_ROLE.ADMIN,
          },
        },
        },
        include: { members: true },
      });
    }

    return {
      success: true,
      workspace,
    };
  } catch (error) {
    console.error("Error initializing workspace:", error);
    throw toAppError(error);
  }
};


export async function getWorkspaces() {
  const user = await requireUser();

  const workspaces = await db.workspace.findMany({
    where: {
      OR: [
        { ownerId: user.id },
        { members: { some: { userId: user.id } } },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  return workspaces;
}

export async function createWorkspace(name: string) {
  const user = await requireUser();

  const workspace = await db.workspace.create({
    data: {
      name,
      ownerId: user.id,
      members: {
        create: {
          userId: user.id,
          role: "ADMIN",
        },
      },
    },
  });

  return workspace;
}


export const getWorkspaceById = async (id?: string) => {
  await requireUser();
  if (!id) return null;

  await requireWorkspaceRole(id, "VIEWER");
  const workspace = await db.workspace.findUnique({
    where: { id },
    include: {
      members: true,
    },
  });
  return workspace;
};