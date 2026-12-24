"use server";

import { db } from "@/lib/db";
import { currentUser } from "@/modules/authentication/actions";
import { MEMBER_ROLE } from "@prisma/client";

export const initializeWorkspace = async () => {
  const user = await currentUser();

  if (!user) {
    return {
      success: true,
      error: "User not found",
    };
  }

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
    return {
      success: false,
      error: "Failed to initialize workspace",
    };
  }
};


export async function getWorkspaces() {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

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
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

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
  if (!id) return null;

  const workspace = await db.workspace.findUnique({
    where: { id },
    include: {
      members: true,
    },
  });
  return workspace;
};