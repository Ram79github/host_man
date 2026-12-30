"use client";

import { useState } from "react";
import { AlertCircle, BookmarkPlus, Plug, PlugZap, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Modal from "@/components/ui/modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { interpolateEnvironmentVariables } from "@/modules/environments/variables";
import type { ActiveEnvironment } from "@/modules/environments/types";
import {
  useCreateWebSocketPreset,
  useDeleteWebSocketPreset,
  useSaveWebSocketMessage,
  useUpdateWebSocketPreset,
  useWebSocketPresets,
} from "../hooks/useWebSocket";
import { useWsStore, type WsMessage } from "../store/useWs";

const NO_PRESET = "no-preset";

function parseProtocols(value: string) {
  return value.split(",").map((protocol) => protocol.trim()).filter(Boolean);
}

function parseParams(value: string) {
  const validationUrl = value.replace(/\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/g, "host");
  return Object.fromEntries(new URL(validationUrl).searchParams.entries());
}

export default function RealtimeConnectionBar({
  workspaceId,
  activeEnvironment,
}: {
  workspaceId?: string;
  activeEnvironment: ActiveEnvironment | null;
}) {
  const [url, setUrl] = useState(() => useWsStore.getState().url ?? "");
  const [protocolsInput, setProtocolsInput] = useState(
    () => useWsStore.getState().options.protocols?.join(", ") ?? "",
  );
  const [autoReconnect, setAutoReconnect] = useState(true);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const status = useWsStore((state) => state.status);
  const error = useWsStore((state) => state.error);
  const reconnectAttempts = useWsStore((state) => state.reconnectAttempts);
  const selectedPresetId = useWsStore((state) => state.selectedPresetId);
  const connect = useWsStore((state) => state.connect);
  const disconnect = useWsStore((state) => state.disconnect);
  const setSelectedPresetId = useWsStore((state) => state.setSelectedPresetId);
  const { data: presets = [], isLoading: isLoadingPresets, isError: isPresetError } =
    useWebSocketPresets(workspaceId);
  const createPreset = useCreateWebSocketPreset(workspaceId);
  const updatePreset = useUpdateWebSocketPreset(workspaceId);
  const deletePreset = useDeleteWebSocketPreset(workspaceId);
  const saveMessage = useSaveWebSocketMessage();

  const activePreset = presets.find((preset) => preset.id === selectedPresetId);
  const isConnecting = status === "connecting" || status === "reconnecting";
  const isConnected = status === "connected";

  const persistMessage = (message: WsMessage) => {
    const presetId = selectedPresetId;
    if (!presetId) return;
    saveMessage.mutate({
      presetId,
      connectionId: message.connectionId,
      direction: message.direction,
      payload: message.raw,
      size: message.size,
      meta: { clientMessageId: message.id },
    }, {
      onError: (saveError) => {
        toast.error(saveError instanceof Error ? saveError.message : "Could not save WebSocket message");
      },
    });
  };

  const selectPreset = (value: string) => {
    if (value === NO_PRESET) {
      setSelectedPresetId(null);
      return;
    }
    const preset = presets.find((item) => item.id === value);
    if (!preset) return;
    const protocols = Array.isArray(preset.protocols)
      ? preset.protocols.filter((item): item is string => typeof item === "string")
      : [];
    setUrl(preset.url);
    setProtocolsInput(protocols.join(", "));
    setSelectedPresetId(preset.id);
  };

  const toggleConnection = () => {
    if (isConnected || isConnecting) {
      disconnect();
      return;
    }
    const resolvedUrl = interpolateEnvironmentVariables(url, activeEnvironment?.values);
    if (resolvedUrl.missing.length > 0) {
      toast.error(`Environment variables not found: ${resolvedUrl.missing.join(", ")}`);
      return;
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(resolvedUrl.value);
    } catch {
      toast.error("Enter a valid WebSocket URL");
      return;
    }
    if (parsedUrl.protocol !== "ws:" && parsedUrl.protocol !== "wss:") {
      toast.error("WebSocket URLs must use ws:// or wss://");
      return;
    }
    connect(resolvedUrl.value, {
      protocols: parseProtocols(protocolsInput),
      autoReconnect,
      onMessage: persistMessage,
      onSend: persistMessage,
      onError: (connectionError) => toast.error(connectionError.message),
    });
  };

  const openSaveDialog = () => {
    setPresetName(activePreset?.name ?? "");
    setIsSaveOpen(true);
  };

  const savePreset = async () => {
    if (!workspaceId) {
      toast.error("Select a workspace before saving a preset");
      return;
    }
    if (!url.trim() || !presetName.trim()) {
      toast.error("Enter a preset name and WebSocket URL");
      return;
    }

    try {
      const resolvedUrl = interpolateEnvironmentVariables(url.trim(), activeEnvironment?.values);
      if (resolvedUrl.missing.length > 0) {
        throw new Error(`Environment variables not found: ${resolvedUrl.missing.join(", ")}`);
      }
      const data = {
        name: presetName.trim(),
        url: url.trim(),
        protocols: parseProtocols(protocolsInput),
        params: parseParams(resolvedUrl.value),
      };
      const preset = activePreset
        ? await updatePreset.mutateAsync({ presetId: activePreset.id, data })
        : await createPreset.mutateAsync(data);
      setSelectedPresetId(preset.id);
      toast.success(activePreset ? "Preset updated" : "Preset saved");
      setIsSaveOpen(false);
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Could not save preset");
    }
  };

  const removePreset = async () => {
    if (!activePreset || !window.confirm(`Delete the "${activePreset.name}" preset?`)) return;
    try {
      await deletePreset.mutateAsync(activePreset.id);
      setSelectedPresetId(null);
      toast.success("Preset deleted");
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete preset");
    }
  };

  const isSaving = createPreset.isPending || updatePreset.isPending;

  return (
    <>
      <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedPresetId ?? NO_PRESET}
            onValueChange={selectPreset}
            disabled={isConnected || isConnecting || isLoadingPresets}
          >
            <SelectTrigger className="w-56 border border-zinc-700 bg-zinc-950 px-3 py-2">
              <SelectValue placeholder={isLoadingPresets ? "Loading presets..." : "Choose a preset"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PRESET}>No preset</SelectItem>
              {presets.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>{preset.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !isConnecting) toggleConnection();
            }}
            placeholder="wss://example.com/socket"
            aria-label="WebSocket URL"
            className="min-w-64 flex-1"
            disabled={isConnected || isConnecting}
          />
          <Input
            value={protocolsInput}
            onChange={(event) => setProtocolsInput(event.target.value)}
            placeholder="Protocols (optional, comma separated)"
            aria-label="WebSocket protocols"
            className="min-w-48 flex-1"
            disabled={isConnected || isConnecting}
          />
          <Button
            type="button"
            onClick={toggleConnection}
            className={isConnected ? "bg-red-600 text-white hover:bg-red-700" : "bg-indigo-500 text-white hover:bg-indigo-600"}
          >
            {isConnected ? <Plug className="size-4" /> : <PlugZap className="size-4" />}
            {isConnected ? "Disconnect" : status === "reconnecting" ? `Reconnecting (${reconnectAttempts})` : status === "connecting" ? "Connecting..." : status === "error" ? "Retry" : "Connect"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={openSaveDialog}
            disabled={!workspaceId || isConnected || isConnecting}
            title={!workspaceId ? "Select a workspace to save presets" : undefined}
          >
            <BookmarkPlus className="size-4" />
            {activePreset ? "Update preset" : "Save preset"}
          </Button>
          {activePreset && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={removePreset}
              disabled={isConnected || isConnecting || deletePreset.isPending}
              aria-label="Delete selected preset"
              title="Delete preset"
            >
              <Trash2 className="size-4 text-red-400" />
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${isConnected ? "bg-green-500" : isConnecting ? "animate-pulse bg-yellow-400" : status === "error" ? "bg-red-400" : "bg-zinc-600"}`} />
            <span className="capitalize">{status}</span>
            {status === "reconnecting" && <span>attempt {reconnectAttempts}</span>}
            {error && <span className="flex items-center gap-1 text-red-400"><AlertCircle className="size-3" />{error}</span>}
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoReconnect}
              onChange={(event) => setAutoReconnect(event.target.checked)}
              disabled={isConnected || isConnecting}
            />
            Auto-reconnect
          </label>
          {isPresetError && <span className="text-red-400">Could not load presets</span>}
        </div>
      </div>

      <Modal
        title={activePreset ? "Update WebSocket preset" : "Save WebSocket preset"}
        description="Save the URL and subprotocols to the selected workspace."
        isOpen={isSaveOpen}
        onClose={() => setIsSaveOpen(false)}
        onSubmit={savePreset}
        submitText={isSaving ? "Saving..." : "Save"}
      >
        <Input
          value={presetName}
          onChange={(event) => setPresetName(event.target.value)}
          placeholder="Preset name"
          autoFocus
        />
      </Modal>
    </>
  );
}
