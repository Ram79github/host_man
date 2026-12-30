"use client";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { useWorkspaceStore } from "@/modules/layout/store";
import RequestPlayground from "@/modules/request/components/request-playground";

import TabbedSidebar from "@/modules/workspace/components/sidebar";

import { useGetWorkspace } from "@/modules/workspace/hooks/workspace";
import { Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getErrorPresentation } from "@/lib/error-handler/errors";

const Page = () => {
  const { selectedWorkspace } = useWorkspaceStore();
  const activeEnvironment = useWorkspaceStore((state) => state.activeEnvironment);
  const { data: currentWorkspace, isLoading, isError, error, refetch } = useGetWorkspace(selectedWorkspace?.id);

return (
  <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
    <ResizablePanel defaultSize={65} minSize={40} className="h-full min-h-0">
      {isLoading ? (
        <div className="flex h-full items-center justify-center">
          <Loader className="size-6 animate-spin text-indigo-500" />
        </div>
      ) : isError ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-red-400">Could not load the selected workspace.</p>
          <p className="max-w-lg wrap-break-word text-xs text-zinc-500">{getErrorPresentation(error).message}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : (
        <RequestPlayground
          workspaceId={currentWorkspace?.id}
          activeEnvironment={activeEnvironment?.workspaceId === currentWorkspace?.id ? activeEnvironment : null}
        />
      )}
    </ResizablePanel>

    <ResizableHandle withHandle />

    <ResizablePanel defaultSize={35} maxSize={40} minSize={25} className="flex h-full min-h-0">
      <div className="h-full w-full min-w-0">
        <TabbedSidebar currentWorkspace={currentWorkspace ?? null} />
      </div>
    </ResizablePanel>
  </ResizablePanelGroup>
)
};

export default Page;