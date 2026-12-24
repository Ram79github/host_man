import { useQuery } from "@tanstack/react-query";

export function useCollections(workspaceId?: string) {
  return useQuery<{ id: string; name?: string }[]>({
    queryKey: ["collections", workspaceId],
    queryFn: async () => [],
  });
}
