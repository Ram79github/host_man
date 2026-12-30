"use server";

import { NotFoundError } from "@/lib/error-handler/errors";
import { requireWorkspaceRole, type WorkspaceRole } from "@/modules/workspace/actions/access";
import { db } from "@/lib/db";
import type {
  CreateWebSocketPresetInput,
  SaveWebSocketMessageInput,
  UpdateWebSocketPresetInput,
} from "../types";

async function requirePresetRole(presetId: string, minRole: WorkspaceRole) {
  const preset = await db.webSocketPreset.findUnique({
    where: { id: presetId },
    select: { workspaceId: true },
  });
  if (!preset) throw new NotFoundError("WebSocket preset not found");
  await requireWorkspaceRole(preset.workspaceId, minRole);
}

function validatePreset(name: string, url: string) {
  if (!name.trim()) throw new Error("Preset name is required");
  let parsedUrl: URL;
  try {
    const validationUrl = url.replace(/\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/g, "host");
    parsedUrl = new URL(validationUrl);
  } catch {
    throw new Error("Enter a valid WebSocket URL");
  }
  if (parsedUrl.protocol !== "ws:" && parsedUrl.protocol !== "wss:") {
    throw new Error("WebSocket URLs must use ws:// or wss://");
  }
}

export async function getWebSocketPresets(workspaceId: string) {
  await requireWorkspaceRole(workspaceId, "VIEWER");
  return db.webSocketPreset.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "asc" },
  });
}

export async function createWebSocketPreset(data: CreateWebSocketPresetInput) {
  await requireWorkspaceRole(data.workspaceId, "EDITOR");
  validatePreset(data.name, data.url);
  return db.webSocketPreset.create({
    data: {
      name: data.name.trim(),
      url: data.url.trim(),
      protocols: data.protocols,
      params: data.params,
      workspaceId: data.workspaceId,
    },
  });
}

export async function updateWebSocketPreset(
  presetId: string,
  data: UpdateWebSocketPresetInput,
) {
  await requirePresetRole(presetId, "EDITOR");
  validatePreset(data.name, data.url);
  return db.webSocketPreset.update({
    where: { id: presetId },
    data: {
      name: data.name.trim(),
      url: data.url.trim(),
      protocols: data.protocols,
      params: data.params,
    },
  });
}

export async function deleteWebSocketPreset(presetId: string) {
  await requirePresetRole(presetId, "ADMIN");
  return db.webSocketPreset.delete({ where: { id: presetId } });
}

export async function saveWebSocketMessage(data: SaveWebSocketMessageInput) {
  await requirePresetRole(data.presetId, "EDITOR");
  if (!Number.isInteger(data.size) || data.size < 0) {
    throw new Error("Message size must be a non-negative integer");
  }
  return db.websocketMessage.create({
    data: {
      presetId: data.presetId,
      connectionId: data.connectionId,
      direction: data.direction,
      payload: data.payload,
      size: data.size,
      ...(data.meta ? { meta: data.meta } : {}),
    },
  });
}

export async function getWebSocketMessages(presetId: string) {
  await requirePresetRole(presetId, "VIEWER");
  const messages = await db.websocketMessage.findMany({
    where: { presetId },
    orderBy: { timestamp: "desc" },
    take: 500,
  });
  return messages.reverse();
}