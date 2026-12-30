"use client";

import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWsStore } from "../store/useWs";
import RealtimeClientServerLogsTable from "./realtime-client-server-logs-table";

export default function RealtimeMessageEditor() {
  const draftMessage = useWsStore((state) => state.draftMessage);
  const isConnected = useWsStore((state) => state.isConnected);
  const setDraftMessage = useWsStore((state) => state.setDraftMessage);
  const send = useWsStore((state) => state.send);

  const sendMessage = () => {
    if (!isConnected) {
      toast.error("Connect to a WebSocket before sending a message");
      return;
    }
    if (!draftMessage.trim()) {
      toast.error("Enter a message to send");
      return;
    }

    let payload: string | number | boolean | object | null = draftMessage;
    try {
      payload = JSON.parse(draftMessage) as string | number | boolean | object | null;
    } catch {
      payload = draftMessage;
    }

    if (send(payload)) {
      toast.success("Message sent");
    } else {
      toast.error("Could not send message");
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-zinc-100">Message editor</h2>
        <span className={`text-xs ${isConnected ? "text-green-400" : "text-zinc-500"}`}>
          {isConnected ? "Connected" : "Not connected"}
        </span>
      </div>
      <textarea
        value={draftMessage}
        onChange={(event) => setDraftMessage(event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") sendMessage();
        }}
        placeholder={'Enter text or JSON message…\nCtrl+Enter to send'}
        aria-label="WebSocket message"
        className="min-h-32 w-full resize-y rounded-md border border-zinc-700 bg-zinc-950 p-3 font-mono text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-indigo-500"
      />
      <div className="flex justify-end">
        <Button type="button" onClick={sendMessage} disabled={!isConnected}>
          <Send className="size-4" />
          Send
        </Button>
      </div>
      <RealtimeClientServerLogsTable />
    </div>
  );
}
