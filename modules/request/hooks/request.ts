"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { REST_METHOD } from "@prisma/client";
import {
  addRequestToCollection,
  getAllRequestFromCollection,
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
  });
}

export function useRunDirectRequest() {
  const setResponseViewerData = useRequestPlaygroundStore((state) => state.setResponseViewerData);
  return useMutation({
    mutationFn: (value: {
      method: REST_METHOD;
      url: string;
      headers?: Record<string, string>;
      parameters?: Record<string, string>;
      body?: string;
    }) => runDirect(value),
    onSuccess: (data) => setResponseViewerData(data),
  });
}
