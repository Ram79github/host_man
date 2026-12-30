"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Clock, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWebSocketMessages } from "../hooks/useWebSocket";
import { useWsStore, type WsMessage } from "../store/useWs";

function savedMessageId(meta: unknown) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  const id = (meta as Record<string, unknown>).clientMessageId;
  return typeof id === "string" ? id : null;
}

export default function RealtimeClientServerLogsTable() {
  const [expandedMessageId, setExpandedMessageId] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const messages = useWsStore((state) => state.messages);
  const selectedPresetId = useWsStore((state) => state.selectedPresetId);
  const { data: savedMessages = [], isLoading, isError } = useWebSocketMessages(selectedPresetId);

  const visibleMessages = useMemo(() => {
    const saved: WsMessage[] = savedMessages.map((message) => ({
      id: message.id,
      direction: message.direction,
      data: message.payload ?? "",
      raw: message.payload ?? "",
      size: message.size ?? new TextEncoder().encode(message.payload ?? "").byteLength,
      timestamp: message.timestamp,
      connectionId: message.connectionId ?? "",
    }));
    const savedClientIds = new Set(savedMessages.map((message) => savedMessageId(message.meta)).filter(Boolean));
    return [...saved, ...messages.filter((message) => !savedClientIds.has(message.id))]
      .sort((left, right) => left.timestamp.getTime() - right.timestamp.getTime());
  }, [messages, savedMessages]);

  useEffect(() => {
    if (tableRef.current) tableRef.current.scrollTop = tableRef.current.scrollHeight;
  }, [visibleMessages.length]);

  const copyMessage = async (message: string) => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Message copied");
    } catch {
      toast.error("Could not copy message");
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-medium text-zinc-100">
          <Clock className="size-4 text-zinc-400" />
          Message history
        </h3>
        <span className="text-xs text-zinc-500">{visibleMessages.length} messages</span>
      </div>
      {isError && selectedPresetId && (
        <p className="px-4 pt-3 text-xs text-red-400">Could not load saved message history.</p>
      )}
      <div ref={tableRef} className="min-h-32 flex-1 overflow-auto">
        {isLoading && visibleMessages.length === 0 ? (
          <p className="p-4 text-sm text-zinc-500">Loading message history...</p>
        ) : visibleMessages.length === 0 ? (
          <p className="p-4 text-sm text-zinc-500">Messages sent and received will appear here.</p>
        ) : (
          <div className="divide-y divide-zinc-800">
            {visibleMessages.map((message, index) => {
              const isOutgoing = message.direction === "OUTGOING";
              const isExpanded = expandedMessageId === message.id;
              return (
                <div
                  key={message.id}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-zinc-900"
                >
                  {isOutgoing
                    ? <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-blue-400" />
                    : <ArrowDownLeft className="mt-0.5 size-4 shrink-0 text-green-400" />}
                  <button
                    type="button"
                    onClick={() => setExpandedMessageId(isExpanded ? null : message.id)}
                    className="min-w-0 flex-1 text-left"
                    aria-expanded={isExpanded}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-x-2 text-xs">
                      <span className={isOutgoing ? "font-medium text-blue-300" : "font-medium text-green-300"}>
                        {isOutgoing ? "Sent" : "Received"}
                      </span>
                      <span className="text-zinc-500">#{index + 1}</span>
                      <span className="text-zinc-500">{message.size} B</span>
                      <span className="text-zinc-500">{message.timestamp.toLocaleString()}</span>
                    </div>
                    <pre className={`overflow-hidden whitespace-pre-wrap break-all font-mono text-xs text-zinc-200 ${isExpanded ? "" : "max-h-10"}`}>
                      {message.data}
                    </pre>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void copyMessage(message.raw)}
                    aria-label="Copy message"
                    title="Copy message"
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
