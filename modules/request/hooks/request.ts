import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addRequestToCollection,
  getAllRequestFromCollection,
  Request,
  run,
  saveRequest,
} from "../actions";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

export function useAddRequestToCollection(collectionId: string) {
  const queryClient = useQueryClient();
  const { updateTabFromSavedRequest, activeTabId } = useRequestPlaygroundStore();
  return useMutation({
    mutationFn: async (value: Request) => addRequestToCollection(collectionId, value),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["requests", collectionId] });
      // @ts-ignore
      updateTabFromSavedRequest(activeTabId!, data);
    },
  });
}

export function useGetAllRequestFromCollection(collectionId: string) {

  return useQuery({
    queryKey: ["requests", collectionId],
    queryFn: async () => getAllRequestFromCollection(collectionId),
  });
}

export function useSaveRequest(id: string) {
 const { updateTabFromSavedRequest, activeTabId } = useRequestPlaygroundStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (value: Request) => saveRequest(id, value),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });

      // @ts-ignore
       updateTabFromSavedRequest(activeTabId!, data);
    },
  });
}


export function useRunRequest(requestId: string) {

  const {setResponseViewerData} = useRequestPlaygroundStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => await run(requestId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      if (
        "success" in data &&
        "requestRun" in data &&
        data.requestRun
      ) {
        setResponseViewerData({
          success: data.success,
          requestRun: {
            id: data.requestRun.id,
            requestId: data.requestRun.requestId,
            status: data.requestRun.status,
            body: data.requestRun.body,
            createdAt: data.requestRun.createdAt?.toString(),
            statusText: data.requestRun.statusText ?? undefined,
            headers: data.requestRun.headers as Record<string, string> | undefined,
            durationMs: data.requestRun.durationMs ?? undefined,
          },
          result:
            "result" in data && data.result
              ? {
                  status: data.result.status,
                  statusText: data.result.statusText,
                  duration: data.result.duration,
                  size:
                    typeof data.result.size === "number"
                      ? data.result.size
                      : undefined,
                }
              : undefined,
        });
      }
    },
  });
}