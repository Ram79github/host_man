"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createWebSocketPreset,
  deleteWebSocketPreset,
  getWebSocketMessages,
  getWebSocketPresets,
  saveWebSocketMessage,
  updateWebSocketPreset,
} from "../actions";
import type {
  CreateWebSocketPresetInput,
  SaveWebSocketMessageInput,
  UpdateWebSocketPresetInput,
} from "../types";

export function useWebSocketPresets(workspaceId?: string) {
  return useQuery({
    queryKey: ["websocket-presets", workspaceId],
    queryFn: () => (workspaceId ? getWebSocketPresets(workspaceId) : []),
    enabled: Boolean(workspaceId),
  });
}

export function useWebSocketMessages(presetId?: string | null) {
  return useQuery({
    queryKey: ["websocket-messages", presetId],
    queryFn: () => (presetId ? getWebSocketMessages(presetId) : []),
    enabled: Boolean(presetId),
  });
}

export function useCreateWebSocketPreset(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<CreateWebSocketPresetInput, "workspaceId">) => {
      if (!workspaceId) throw new Error("Select a workspace before saving a preset");
      return createWebSocketPreset({ ...data, workspaceId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["websocket-presets", workspaceId] }),
  });
}

export function useUpdateWebSocketPreset(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { presetId: string; data: UpdateWebSocketPresetInput }) =>
      updateWebSocketPreset(input.presetId, input.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["websocket-presets", workspaceId] }),
  });
}

export function useDeleteWebSocketPreset(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteWebSocketPreset,
    onSuccess: async (_, presetId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["websocket-presets", workspaceId] }),
        queryClient.removeQueries({ queryKey: ["websocket-messages", presetId] }),
      ]);
    },
  });
}

export function useSaveWebSocketMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SaveWebSocketMessageInput) => saveWebSocketMessage(data),
    onSuccess: (_, input) =>
      queryClient.invalidateQueries({ queryKey: ["websocket-messages", input.presetId] }),
  });
}
