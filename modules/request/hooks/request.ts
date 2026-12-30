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
  const setResponseViewerData = useRequestPlaygroundStore((state) => state.setResponseViewerData);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (value: Parameters<typeof runDirect>[0]) => runDirect(value),
    onSuccess: (data, variables) => {
      setResponseViewerData(data);
      return variables.requestId
        ? queryClient.invalidateQueries({ queryKey: ["request-history"] })
        : undefined;
    },
  });
}
