"use client";

import { useEffect, useState } from "react";

export type Workspace = {
  id: string;
  name: string;
};

export function useWorkspaces() {
  const [data, setData] = useState<Workspace[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/api/workspaces");
        if (response.ok) setData(await response.json());
      } catch {
        setData([]);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  return { data, isLoading };
}

export function useCreateWorkspace() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async (name: string) => {
    setIsPending(true);
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new Error("Failed to create workspace");
      return await response.json();
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
}
