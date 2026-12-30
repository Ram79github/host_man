"use client";
import RealtimeConnectionBar from '@/modules/realtime/components/realtime-connection-bar'
import RealtimeMessageEditor from '@/modules/realtime/components/realtime-message-editor'
import { useWorkspaceStore } from '@/modules/layout/store'

const RealtimePage = () => {
  const selectedWorkspace = useWorkspaceStore((state) => state.selectedWorkspace);
  const activeEnvironment = useWorkspaceStore((state) => state.activeEnvironment);
  const workspaceId = selectedWorkspace?.id;
  const environment = activeEnvironment?.workspaceId === workspaceId ? activeEnvironment : null;

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 px-6 py-6">
        <h1 className="text-2xl font-bold">WebSocket</h1>
        <p className="text-sm text-muted-foreground">Connect to a WebSocket server and start testing.</p>
        <RealtimeConnectionBar workspaceId={workspaceId} activeEnvironment={environment} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto px-6 pb-6">
        <RealtimeMessageEditor />
      </div>
    </div>
  );
}

export default RealtimePage