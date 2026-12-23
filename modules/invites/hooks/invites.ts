"use client";

import { useEffect, useState } from "react";

type WorkspaceMember = {
  id: string;
  user: {
    name: string;
    image: string | null;
  };
};

export function useGenerateWorkspaceInvite(workspaceId: string) {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async () => {
    setIsPending(true);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/invite`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to generate invite");
      const data = await response.json();
      return typeof data === "string" ? data : data.inviteLink;
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
}

export function useGetWorkspaceMemebers(workspaceId: string) {
  const [data, setData] = useState<WorkspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!workspaceId) {
      setData([]);
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        const response = await fetch(`/api/workspaces/${workspaceId}/members`);
        if (response.ok) setData(await response.json());
      } catch {
        setData([]);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [workspaceId]);

  return { data, isLoading };
}
