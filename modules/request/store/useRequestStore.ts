"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import type { ResponseData } from "../components/response-viewer";

export type RequestTab = {
  id: string;
  title: string;
  method: string;
  url: string;
  body?: string;
  headers?: string;
  parameters?: string;
  unsavedChanges?: boolean;
  requestId?: string;
  collectionId?: string;
  workspaceId?: string;
};

type PlaygroundState = {
  tabs: RequestTab[];
  activeTabId: string | null;
  responseViewerData: ResponseData | null;
  addTab: () => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
  openRequestTab: (request: any) => void;
  setResponseViewerData: (data: ResponseData | null) => void;
};

export const useRequestPlaygroundStore = create<PlaygroundState>((set) => ({
  tabs: [{
    id: "initial-request",
    title: "Request",
    method: "GET",
    url: "https://echo.hoppscotch.io",
    unsavedChanges: false,
  }],
  activeTabId: "initial-request",
  responseViewerData: null,
  setResponseViewerData: (data) => set({ responseViewerData: data }),
  addTab: () => set((state) => {
    const tab: RequestTab = {
      id: nanoid(),
      title: "Untitled",
      method: "GET",
      url: "",
      body: "",
      headers: "",
      parameters: "",
      unsavedChanges: true,
    };
    return { tabs: [...state.tabs, tab], activeTabId: tab.id };
  }),
  closeTab: (id) => set((state) => {
    const tabs = state.tabs.filter((tab) => tab.id !== id);
    return {
      tabs,
      activeTabId: state.activeTabId === id ? tabs[0]?.id ?? null : state.activeTabId,
    };
  }),
  setActiveTab: (id) => set({ activeTabId: id }),
  updateTab: (id, data) => set((state) => ({
    tabs: state.tabs.map((tab) => tab.id === id ? { ...tab, ...data, unsavedChanges: true } : tab),
  })),
  openRequestTab: (request) => set((state) => {
    const existing = state.tabs.find((tab) => tab.requestId === request.id);
    if (existing) return { activeTabId: existing.id };
    const tab: RequestTab = {
      id: nanoid(),
      title: request.name || "Untitled",
      method: request.method,
      url: request.url,
      body: typeof request.body === "string" ? request.body : request.body ? JSON.stringify(request.body) : "",
      headers: typeof request.headers === "string" ? request.headers : request.headers ? JSON.stringify(request.headers) : "",
      parameters: typeof request.parameters === "string" ? request.parameters : request.parameters ? JSON.stringify(request.parameters) : "",
      requestId: request.id,
      collectionId: request.collectionId,
      unsavedChanges: false,
    };
    return { tabs: [...state.tabs, tab], activeTabId: tab.id };
  }),
}));
