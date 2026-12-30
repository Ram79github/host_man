"use client";

import { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { LoaderCircle, Plus, Unplug, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Modal from "@/components/ui/modal";
import { getTabState, useRequestPlaygroundStore, type RequestTab } from "../store/useRequestStore";
import RequestBar from "./request-bar";
import RequestEditorArea from "./request-editor-area";
import ResponseViewer from "./response-viewer";
import SaveRequestButton from "./save-request-button";
import CurlImportModal from "./curl-import-modal";
import type { ActiveEnvironment } from "@/modules/environments/types";

export default function RequestPlayground({
  workspaceId,
  activeEnvironment,
}: {
  workspaceId?: string;
  activeEnvironment: ActiveEnvironment | null;
}) {
  const { tabs, activeTabId, tabStates, addTab, closeTab, setActiveTab, updateTab } = useRequestPlaygroundStore();
  const [pendingCloseTab, setPendingCloseTab] = useState<RequestTab | null>(null);
  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const activeTabState = getTabState(tabStates, activeTabId);

  const requestCloseTab = (tab: RequestTab) => {
    if (tab.unsavedChanges) {
      setPendingCloseTab(tab);
      return;
    }
    closeTab(tab.id);
  };

  useHotkeys("ctrl+shift+n, meta+shift+n", (event) => {
    event.preventDefault();
    addTab();
  });

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex min-h-12 items-center justify-between border-b border-zinc-800 bg-zinc-900">
        <div role="tablist" aria-label="Requests" className="flex min-w-0 items-center overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTabId === tab.id;
            const tabState = getTabState(tabStates, tab.id);
            return (
              <div
                key={tab.id}
                role="tab"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActiveTab(tab.id);
                  }
                }}
                className={`group flex shrink-0 items-center gap-2 border-t-2 px-4 py-2 text-sm ${isActive ? "border-indigo-500 bg-zinc-800 text-white" : "border-transparent text-zinc-400"}`}
              >
                <span className="font-bold text-green-400">{tab.method}</span>
                <span className="max-w-40 truncate">{tab.title}</span>
                {tabState.isLoading && (
                  <LoaderCircle className="size-3.5 animate-spin text-indigo-400" aria-label="Sending" />
                )}
                {!tabState.isLoading && tab.unsavedChanges && <span className="text-red-400 group-hover:hidden">•</span>}
                <button
                  type="button"
                  aria-label={`Close ${tab.title}`}
                  className="hidden group-hover:block"
                  onClick={(event) => {
                    event.stopPropagation();
                    requestCloseTab(tab);
                  }}
                >
                  <X className="size-4" />
                </button>
              </div>
            );
          })}
          <button type="button" aria-label="New request" onClick={addTab} className="shrink-0 px-3 py-2 text-zinc-400 hover:text-white">
            <Plus className="size-4" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-1 px-2">
          <CurlImportModal />
          {activeTab && <SaveRequestButton tab={activeTab} workspaceId={workspaceId} />}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
        {activeTab ? (
          <>
            <RequestBar tab={activeTab} updateTab={updateTab} activeEnvironment={activeEnvironment} />
            <RequestEditorArea key={activeTab.id} tab={activeTab} updateTab={updateTab} />
            {activeTabState.error && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-300"
              >
                {activeTabState.error}
              </div>
            )}
            {activeTabState.response && <ResponseViewer responseData={activeTabState.response} />}
          </>
        ) : (
          <div className="flex h-full min-h-64 flex-col items-center justify-center gap-4">
            <div className="flex size-20 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900">
              <Unplug className="size-10 text-indigo-400" />
            </div>
            <p className="text-sm text-zinc-400">No request is open.</p>
            <Button type="button" onClick={addTab} className="bg-indigo-500 text-white hover:bg-indigo-600">
              <Plus className="size-4" />
              New Request
            </Button>
          </div>
        )}
      </div>
      <Modal
        title="Close unsaved request?"
        description={`"${pendingCloseTab?.title ?? "Untitled"}" has unsaved changes. Closing it will discard them.`}
        isOpen={Boolean(pendingCloseTab)}
        onClose={() => setPendingCloseTab(null)}
        onSubmit={() => {
          if (pendingCloseTab) closeTab(pendingCloseTab.id);
          setPendingCloseTab(null);
        }}
        submitText="Discard and close"
      >
        <p className="text-sm text-zinc-400">
          Save the request first if you want to keep your changes.
        </p>
      </Modal>
    </div>
  );
}
