import type { DIRECTION, Prisma } from "@prisma/client";

export type CreateWebSocketPresetInput = {
  name: string;
  url: string;
  protocols?: string[];
  params?: Record<string, string>;
  workspaceId: string;
};

export type UpdateWebSocketPresetInput = {
  name: string;
  url: string;
  protocols?: string[];
  params?: Record<string, string>;
};

export type SaveWebSocketMessageInput = {
  presetId: string;
  connectionId: string;
  direction: DIRECTION;
  payload: string;
  size: number;
  meta?: Prisma.InputJsonValue;
};
