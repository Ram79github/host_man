"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import { REST_METHOD } from "@prisma/client";
import { buildRequestConfig } from "../request-config";
import type { ResponseData } from "../components/response-viewer";

export type RequestTab = {
  id: string;
  title: string;
  method: REST_METHOD;
  url: string;
  body?: string;
  headers?: string;
  parameters?: string;
  bodyContentType?: string;
  unsavedChanges?: boolean;
  requestId?: string;
  collectionId?: string;
  workspaceId?: string;
};

export type SavedRequest = {
  id: string;
  name: string;
  method: REST_METHOD;
  url: string;
  body: unknown;
  headers: unknown;
  parameters: unknown;
  collectionId: string;
};

type PlaygroundState = {
  tabs: RequestTab[];
  activeTabId: string | null;
  responseViewerData: ResponseData | null;
  addTab: () => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
  markTabSaved: (id: string, requestId: string, collectionId: string, title: string) => void;
  updateTabFromSavedRequest: (id: string, request: SavedRequest) => void;
  openRequestTab: (request: SavedRequest) => void;
  setResponseViewerData: (data: ResponseData | null) => void;
};

const toEditorText = (value: unknown) =>
  value == null ? "" : typeof value === "string" ? value : JSON.stringify(value);

const savedRequestFields = (request: SavedRequest) => ({
  title: request.name || "Untitled",
  method: request.method,
  url: request.url,
  body: toEditorText(request.body),
  headers: toEditorText(request.headers),
  parameters: toEditorText(request.parameters),
  bodyContentType: buildRequestConfig({
    method: REST_METHOD.GET,
    headers: request.headers,
    parameters: request.parameters,
  }).bodyContentType,
  requestId: request.id,
  collectionId: request.collectionId,
  unsavedChanges: false,
});

export const useRequestPlaygroundStore = create<PlaygroundState>((set) => ({
  tabs: [{
    id: "initial-request",
    title: "Request",
    method: REST_METHOD.GET,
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
      method: REST_METHOD.GET,
      url: "",
      body: "",
      headers: "",
      parameters: "",
      bodyContentType: "application/json",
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
  markTabSaved: (id, requestId, collectionId, title) => set((state) => ({
    tabs: state.tabs.map((tab) => tab.id === id
      ? { ...tab, requestId, collectionId, title, unsavedChanges: false }
      : tab),
  })),
  updateTabFromSavedRequest: (id, request) => set((state) => ({
    tabs: state.tabs.map((tab) => tab.id === id
      ? { ...tab, ...savedRequestFields(request) }
      : tab),
  })),
  openRequestTab: (request) => set((state) => {
    const tab: RequestTab = {
      id: nanoid(),
      ...savedRequestFields(request),
    };
    return { tabs: [...state.tabs, tab], activeTabId: tab.id, responseViewerData: null };
  }),
}));
