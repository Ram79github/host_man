"use client";

import { nanoid } from "nanoid";
import { create } from "zustand";

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error" | "reconnecting";
export type MessageDirection = "INCOMING" | "OUTGOING";

export type WsMessage = {
  id: string;
  direction: MessageDirection;
  data: string;
  raw: string;
  size: number;
  timestamp: Date;
  connectionId: string;
};

export type WsOptions = {
  protocols?: string[];
  autoReconnect?: boolean;
  reconnectDelayMs?: number;
  maxReconnectAttempts?: number;
  onMessage?: (message: WsMessage) => void;
  onSend?: (message: WsMessage) => void;
  onError?: (error: Error) => void;
};

type WsStore = {
  ws: WebSocket | null;
  url: string | null;
  status: ConnectionStatus;
  error: string | null;
  messages: WsMessage[];
  options: WsOptions;
  connectionId: string | null;
  selectedPresetId: string | null;
  reconnectAttempts: number;
  reconnectTimeoutId: ReturnType<typeof setTimeout> | null;
  generation: number;
  draftMessage: string;
  isConnected: boolean;
  isConnecting: boolean;
  isReconnecting: boolean;
  connect: (url: string, options?: WsOptions) => void;
  disconnect: (code?: number, reason?: string) => void;
  send: (data: string | number | boolean | object | null) => boolean;
  clearMessages: () => void;
  setMessages: (messages: WsMessage[]) => void;
  setDraftMessage: (message: string) => void;
  setSelectedPresetId: (presetId: string | null) => void;
};

const MAX_MESSAGES = 500;

function connectionFlags(status: ConnectionStatus) {
  return {
    status,
    isConnected: status === "connected",
    isConnecting: status === "connecting",
    isReconnecting: status === "reconnecting",
  };
}

async function readMessage(data: unknown) {
  if (typeof data === "string") {
    return { text: data, size: new TextEncoder().encode(data).byteLength };
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    return { text: await data.text(), size: data.size };
  }
  if (data instanceof ArrayBuffer) {
    return { text: new TextDecoder().decode(data), size: data.byteLength };
  }
  if (ArrayBuffer.isView(data)) {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    return { text: new TextDecoder().decode(bytes), size: data.byteLength };
  }
  const text = String(data);
  return { text, size: new TextEncoder().encode(text).byteLength };
}

export const useWsStore = create<WsStore>((set, get) => {
  const appendMessage = (
    direction: MessageDirection,
    data: string,
    size: number,
    connectionId: string,
  ) => {
    const message: WsMessage = {
      id: nanoid(),
      direction,
      data,
      raw: data,
      size,
      timestamp: new Date(),
      connectionId,
    };
    set((state) => ({ messages: [...state.messages, message].slice(-MAX_MESSAGES) }));
    return message;
  };

  const scheduleReconnect = (generation: number) => {
    const state = get();
    if (state.generation !== generation || !state.url || !state.options.autoReconnect) return;

    const maxAttempts = state.options.maxReconnectAttempts ?? 5;
    if (state.reconnectAttempts >= maxAttempts) {
      set({
        ...connectionFlags("error"),
        error: "Maximum reconnect attempts reached",
        reconnectTimeoutId: null,
      });
      return;
    }

    const attempt = state.reconnectAttempts + 1;
    const delay = Math.min((state.options.reconnectDelayMs ?? 1000) * 2 ** (attempt - 1), 30_000);
    const timeoutId = setTimeout(() => {
      const latest = get();
      if (latest.generation !== generation || !latest.url) return;
      set({ reconnectTimeoutId: null });
      openSocket(latest.url, latest.options, generation);
    }, delay);

    set({
      ...connectionFlags("reconnecting"),
      reconnectAttempts: attempt,
      reconnectTimeoutId: timeoutId,
    });
  };

  const openSocket = (url: string, options: WsOptions, generation: number) => {
    let socket: WebSocket;
    try {
      socket = options.protocols?.length
        ? new WebSocket(url, options.protocols)
        : new WebSocket(url);
    } catch (error) {
      const connectionError = error instanceof Error ? error : new Error("Could not create WebSocket");
      set({
        ws: null,
        ...connectionFlags("error"),
        error: connectionError.message,
      });
      options.onError?.(connectionError);
      return;
    }

    set({ ws: socket });
    socket.onopen = () => {
      if (get().generation !== generation) {
        socket.close();
        return;
      }
      set({
        ...connectionFlags("connected"),
        error: null,
        reconnectAttempts: 0,
      });
    };

    socket.onmessage = (event) => {
      void readMessage(event.data).then(({ text, size }) => {
        const latest = get();
        if (latest.generation !== generation || !latest.connectionId) return;
        const message = appendMessage("INCOMING", text, size, latest.connectionId);
        options.onMessage?.(message);
      }).catch((error: unknown) => {
        if (get().generation !== generation) return;
        const connectionError = error instanceof Error ? error : new Error("Could not read WebSocket message");
        set({ error: connectionError.message });
        options.onError?.(connectionError);
      });
    };

    socket.onerror = () => {
      if (get().generation !== generation) return;
      const connectionError = new Error("WebSocket connection error");
      set({ ...connectionFlags("error"), error: connectionError.message });
      options.onError?.(connectionError);
    };

    socket.onclose = (event) => {
      const state = get();
      if (state.generation !== generation) return;
      set({ ws: null });
      if (event.code !== 1000 && options.autoReconnect) {
        scheduleReconnect(generation);
      } else {
        set({ ...connectionFlags("disconnected"), reconnectTimeoutId: null });
      }
    };
  };

  return {
    ws: null,
    url: null,
    ...connectionFlags("disconnected"),
    error: null,
    messages: [],
    options: {},
    connectionId: null,
    selectedPresetId: null,
    reconnectAttempts: 0,
    reconnectTimeoutId: null,
    draftMessage: "",
    generation: 0,
    connect: (url, options = {}) => {
      const current = get();
      if (current.reconnectTimeoutId) clearTimeout(current.reconnectTimeoutId);

      const generation = current.generation + 1;
      current.ws?.close(1000, "Replacing connection");
      const normalizedUrl = url.trim();
      const connectionOptions = {
        autoReconnect: true,
        reconnectDelayMs: 1000,
        maxReconnectAttempts: 5,
        ...options,
      };

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(normalizedUrl);
      } catch {
        set({
          generation,
          ws: null,
          url: normalizedUrl,
          options: connectionOptions,
          connectionId: null,
          reconnectAttempts: 0,
          reconnectTimeoutId: null,
          ...connectionFlags("error"),
          error: "Enter a valid WebSocket URL",
        });
        return;
      }

      if (parsedUrl.protocol !== "ws:" && parsedUrl.protocol !== "wss:") {
        set({
          generation,
          ws: null,
          url: normalizedUrl,
          options: connectionOptions,
          connectionId: null,
          reconnectAttempts: 0,
          reconnectTimeoutId: null,
          ...connectionFlags("error"),
          error: "WebSocket URLs must use ws:// or wss://",
        });
        return;
      }

      set({
        generation,
        url: normalizedUrl,
        options: connectionOptions,
        connectionId: nanoid(),
        reconnectAttempts: 0,
        reconnectTimeoutId: null,
        error: null,
        ...connectionFlags("connecting"),
      });
      openSocket(normalizedUrl, connectionOptions, generation);
    },
    disconnect: (code = 1000, reason = "") => {
      const state = get();
      if (state.reconnectTimeoutId) clearTimeout(state.reconnectTimeoutId);
      set({
        generation: state.generation + 1,
        ws: null,
        connectionId: null,
        reconnectAttempts: 0,
        reconnectTimeoutId: null,
        error: null,
        ...connectionFlags("disconnected"),
      });
      state.ws?.close(code, reason);
    },
    send: (data) => {
      const state = get();
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN || !state.connectionId) return false;

      try {
        const raw = typeof data === "string" ? data : JSON.stringify(data);
        if (raw === undefined) return false;
        state.ws.send(raw);
        const message = appendMessage(
          "OUTGOING",
          raw,
          new TextEncoder().encode(raw).byteLength,
          state.connectionId,
        );
        state.options.onSend?.(message);
        return true;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : "Could not send WebSocket message" });
        return false;
      }
    },
    clearMessages: () => set({ messages: [] }),
    setMessages: (messages) => set({ messages: messages.slice(-MAX_MESSAGES) }),
    setDraftMessage: (draftMessage) => set({ draftMessage }),
    setSelectedPresetId: (selectedPresetId) => set((state) => (
      state.selectedPresetId === selectedPresetId
        ? { selectedPresetId }
        : { selectedPresetId, messages: [] }
    )),
  };
});
