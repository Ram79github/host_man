"use server";

import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/error-handler/errors";
import { requireWorkspaceRole, type WorkspaceRole } from "@/modules/workspace/actions/access";

async function requireCollectionRole(
  collectionId: string,
  minRole: WorkspaceRole,
) {
  const collection = await db.collection.findUnique({
    where: { id: collectionId },
    select: { workspaceId: true },
  });
  if (!collection) throw new NotFoundError("Collection not found");
  await requireWorkspaceRole(collection.workspaceId, minRole);
}

export async function getCollections(workspaceId: string) {
  await requireWorkspaceRole(workspaceId, "VIEWER");
  return db.collection.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCollection(workspaceId: string, name: string) {
  await requireWorkspaceRole(workspaceId, "EDITOR");
  return db.collection.create({
    data: { name, workspaceId },
  });
}

export async function editCollection(collectionId: string, name: string) {
  await requireCollectionRole(collectionId, "EDITOR");
  return db.collection.update({
    where: { id: collectionId },
    data: { name },
  });
}

export async function deleteCollection(collectionId: string) {
  await requireCollectionRole(collectionId, "ADMIN");
  return db.collection.delete({ where: { id: collectionId } });
}
