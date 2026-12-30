"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addRequestToCollection,
  getAllRequestFromCollection,
  getRequestHistory,
  runDirect,
  saveRequest,
} from "../actions";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

export function useGetAllRequestFromCollection(collectionId: string) {
  return useQuery({
    queryKey: ["requests", collectionId],
    queryFn: () => getAllRequestFromCollection(collectionId),
  });
}

export function useRequestHistory(workspaceId?: string) {
  return useQuery({
    queryKey: ["request-history", workspaceId],
    queryFn: () => (workspaceId ? getRequestHistory(workspaceId) : []),
    enabled: Boolean(workspaceId),
  });
}

export function useAddRequestToCollection(collectionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (value: Parameters<typeof addRequestToCollection>[1]) =>
      addRequestToCollection(collectionId, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["requests", collectionId] }),
  });
}

export function useSaveRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (value: Parameters<typeof saveRequest>[1]) => saveRequest(id, value),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["requests"] }),
        queryClient.invalidateQueries({ queryKey: ["request-history"] }),
      ]),
  });
}

export function useRunDirectRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tabId: _tabId, ...requestData }: Parameters<typeof runDirect>[0] & { tabId: string }) => {
      void _tabId;
      return runDirect(requestData);
    },
    onMutate: (variables) => {
      const store = useRequestPlaygroundStore.getState();
      if (!store.tabs.some((tab) => tab.id === variables.tabId)) return;
      store.setTabLoading(variables.tabId, true);
      store.setTabError(variables.tabId, null);
    },
    onSuccess: (data, variables) => {
      const store = useRequestPlaygroundStore.getState();
      if (store.tabs.some((tab) => tab.id === variables.tabId)) {
        store.setTabResponse(variables.tabId, data);
        const errorMessage =
          data.result && "error" in data.result
            ? data.result.error
            : !data.success
              ? data.requestRun.statusText || "Request failed"
              : null;
        store.setTabError(variables.tabId, errorMessage);
      }
      return variables.requestId
        ? queryClient.invalidateQueries({ queryKey: ["request-history"] })
        : undefined;
    },
    onError: (error, variables) => {
      const store = useRequestPlaygroundStore.getState();
      if (!store.tabs.some((tab) => tab.id === variables.tabId)) return;
      store.setTabError(
        variables.tabId,
        error instanceof Error ? error.message : "Failed to send request",
      );
    },
    onSettled: (_data, _error, variables) => {
      const store = useRequestPlaygroundStore.getState();
      if (!store.tabs.some((tab) => tab.id === variables.tabId)) return;
      store.setTabLoading(variables.tabId, false);
    },
  });
}
