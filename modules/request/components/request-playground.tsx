"use client";

import { useHotkeys } from "react-hotkeys-hook";
import { Unplug, X } from "lucide-react";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import RequestBar from "./request-bar";
import RequestEditorArea from "./request-editor-area";
import ResponseViewer from "./response-viewer";

export default function RequestPlayground() {
  const { tabs, activeTabId, addTab, closeTab, setActiveTab, updateTab, responseViewerData } = useRequestPlaygroundStore();
  const activeTab = tabs.find((tab) => tab.id === activeTabId);

  useHotkeys("ctrl+shift+n, meta+shift+n", (event) => {
    event.preventDefault();
    addTab();
  });

  if (!activeTab) {
    return (
      <div className="flex h-full flex-col items-center justify-center space-y-4">
        <div className="flex size-36 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900">
          <Unplug className="size-16 text-indigo-400" />
        </div>
        <div className="space-y-2 rounded-lg bg-zinc-900 p-4">
          <div className="flex items-center justify-between gap-8">
            <kbd className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-indigo-400">Ctrl+Shift+N</kbd>
            <span className="text-sm font-semibold text-zinc-400">New Request</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center border-b border-zinc-800 bg-zinc-900">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`group flex items-center gap-2 border-t-2 px-4 py-2 text-sm ${activeTabId === tab.id ? "border-indigo-500 bg-zinc-800 text-white" : "border-transparent text-zinc-400"}`}
          >
            <span className="font-bold text-green-400">{tab.method}</span>
            <span className="max-w-40 truncate">{tab.title}</span>
            {tab.unsavedChanges && <span className="text-red-400 group-hover:hidden">•</span>}
            <X className="hidden size-4 group-hover:block" onClick={(event) => { event.stopPropagation(); closeTab(tab.id); }} />
          </button>
        ))}
        <button type="button" onClick={addTab} className="px-3 py-2 text-zinc-400 hover:text-white">+</button>
      </div>
      <div className="flex-1 overflow-auto px-4 py-4">
        <RequestBar tab={activeTab} updateTab={updateTab} />
        <RequestEditorArea tab={activeTab} updateTab={updateTab} />
        {responseViewerData && <ResponseViewer responseData={responseViewerData} />}
      </div>
    </div>
  );
}
