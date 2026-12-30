"use client";

import { useHotkeys } from "react-hotkeys-hook";
import { Plus, Unplug, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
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
  const { tabs, activeTabId, addTab, closeTab, setActiveTab, updateTab, responseViewerData } = useRequestPlaygroundStore();
  const activeTab = tabs.find((tab) => tab.id === activeTabId);

  useHotkeys("ctrl+shift+n, meta+shift+n", (event) => {
    event.preventDefault();
    addTab();
  });

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex min-h-12 items-center justify-between border-b border-zinc-800 bg-zinc-900">
        <div role="tablist" aria-label="Requests" className="flex min-w-0 items-center">
          {tabs.map((tab) => {
            const isActive = activeTabId === tab.id;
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
                className={`group flex items-center gap-2 border-t-2 px-4 py-2 text-sm ${isActive ? "border-indigo-500 bg-zinc-800 text-white" : "border-transparent text-zinc-400"}`}
              >
                <span className="font-bold text-green-400">{tab.method}</span>
                <span className="max-w-40 truncate">{tab.title}</span>
                {tab.unsavedChanges && <span className="text-red-400 group-hover:hidden">•</span>}
                <button
                  type="button"
                  aria-label={`Close ${tab.title}`}
                  className="hidden group-hover:block"
                  onClick={(event) => {
                    event.stopPropagation();
                    closeTab(tab.id);
                  }}
                >
                  <X className="size-4" />
                </button>
              </div>
            );
          })}
          <button type="button" aria-label="New request" onClick={addTab} className="px-3 py-2 text-zinc-400 hover:text-white">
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
            {responseViewerData && <ResponseViewer responseData={responseViewerData} />}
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
    </div>
  );
}
