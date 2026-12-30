"use client";

import { Clock } from "lucide-react";
import { useRequestHistory } from "../hooks/request";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

export default function RequestHistory({ workspaceId }: { workspaceId?: string }) {
  const { data: runs = [], isLoading, isError } = useRequestHistory(workspaceId);
  const openRequestTab = useRequestPlaygroundStore((state) => state.openRequestTab);
  const setResponseViewerData = useRequestPlaygroundStore((state) => state.setResponseViewerData);

  if (isLoading) return <p className="p-4 text-sm text-zinc-500">Loading history...</p>;
  if (isError) return <p className="p-4 text-sm text-red-400">Could not load request history.</p>;
  if (runs.length === 0) return <p className="p-4 text-sm text-zinc-500">No saved request runs yet.</p>;

  return (
    <div className="divide-y divide-zinc-800">
      {runs.map((run) => (
        <button
          key={run.id}
          type="button"
          onClick={() => {
            openRequestTab(run.request);
            setResponseViewerData({
              success: run.status >= 200 && run.status < 400,
              requestRun: {
                id: run.id,
                status: run.status,
                statusText: run.statusText ?? "",
                headers: run.headers,
                body: run.body,
                durationMs: run.durationMs ?? 0,
              },
            });
          }}
          className="flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-zinc-900"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-zinc-200">{run.request.name}</span>
            <span className={`shrink-0 text-xs ${run.status >= 200 && run.status < 400 ? "text-green-400" : "text-red-400"}`}>
              {run.status || "Error"} {run.statusText}
            </span>
          </div>
          <span className="truncate text-xs text-zinc-400">
            <strong className="mr-2 text-indigo-300">{run.request.method}</strong>
            {run.request.url}
          </span>
          <span className="flex items-center gap-1 text-xs text-zinc-500">
            <Clock className="size-3" />
            {run.durationMs ?? 0} ms · {new Date(run.createdAt).toLocaleString()}
          </span>
        </button>
      ))}
    </div>
  );
}
