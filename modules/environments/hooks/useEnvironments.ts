"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEnvironment,
  deleteEnvironment,
  getEnvironments,
  updateEnvironment,
} from "../actions";
import type { EnvironmentValues } from "../types";

export function useEnvironments(workspaceId?: string) {
  return useQuery({
    queryKey: ["environments", workspaceId],
    queryFn: () => {
      if (!workspaceId) throw new Error("Select a workspace to load environments");
      return getEnvironments(workspaceId);
    },
    enabled: Boolean(workspaceId),
  });
}

export function useCreateEnvironment(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => {
      if (!workspaceId) throw new Error("Select a workspace before creating an environment");
      return createEnvironment(workspaceId, name);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] }),
  });
}

export function useUpdateEnvironment(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; name: string; values: EnvironmentValues }) =>
      updateEnvironment(input.id, input.name, input.values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] }),
  });
}

export function useDeleteEnvironment(workspaceId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteEnvironment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] }),
  });
}
