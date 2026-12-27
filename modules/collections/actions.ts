"use server";

import { db } from "@/lib/db";

export async function getCollections(workspaceId: string) {
  return db.collection.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCollection(workspaceId: string, name: string) {
  return db.collection.create({
    data: { name, workspaceId },
  });
}

export async function editCollection(collectionId: string, name: string) {
  return db.collection.update({
    where: { id: collectionId },
    data: { name },
  });
}

export async function deleteCollection(collectionId: string) {
  return db.collection.delete({ where: { id: collectionId } });
}
