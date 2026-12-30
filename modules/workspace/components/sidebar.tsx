import { Button } from "@/components/ui/button";
import { Archive, Braces, Clock, Code, Copy, Share2, ExternalLink, HelpCircle, Plus, Search, Loader } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import CreateCollection from '../../collections/components/create-collection';
import { useCollections } from '@/modules/collections/hooks/collections';
import EmptyCollections from '../../collections/components/empty-collections';
import CollectionFolder from '@/modules/collections/components/collection-folder';
import RequestHistory from "@/modules/request/components/request-history";
import EnvironmentManager from "@/modules/environments/components/environment-manager";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { formatCurlCommand } from "@/modules/request/curl";
import type { getWorkspaceById } from "../actions";


interface Props {
  currentWorkspace: Awaited<ReturnType<typeof getWorkspaceById>>;
}

const TabbedSidebar = ({ currentWorkspace }: Props) => {
  const [activeTab, setActiveTab] = useState("Collections");
  const [isModalOpen, setIsModalOpen] = useState(false); 

  const { data: collections, isLoading, isError } = useCollections(currentWorkspace?.id);
  const activeRequestTab = useRequestPlaygroundStore((state) =>
    state.tabs.find((tab) => tab.id === state.activeTabId) ?? null,
  );

  const sidebarItems = [
    { icon: Archive, label: "Collections" },
    { icon: Clock, label: "History" },
    { icon: Braces, label: "Environments" },
    { icon: Share2, label: "Share" },
    { icon: Code, label: "Code" },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "Collections":
        if (isLoading) {
          return <div className="flex h-full items-center justify-center"><Loader className="size-6 animate-spin text-indigo-400" /></div>;
        }
        if (isError) {
          return <div className="p-4 text-sm text-red-400">Could not load collections.</div>;
        }
        return (
          <div className="h-full bg-zinc-950 text-zinc-100 flex flex-col">
         
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-zinc-400">{currentWorkspace?.name}</span>
                <span className="text-zinc-600">›</span>
                <span className="text-sm font-medium">Collections</span>
              </div>
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-zinc-400 hover:text-zinc-300 cursor-pointer" />
                <ExternalLink className="w-4 h-4 text-zinc-400 hover:text-zinc-300 cursor-pointer" />
              </div>
            </div>
            

         
            <div className="p-4 border-b border-zinc-800">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>

          
            <div className="p-4 border-b border-zinc-800">
              <Button variant="ghost" onClick={() => setIsModalOpen(true)}>
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">New</span>
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {collections && collections.length > 0 ? (
                collections.map((collection) => (
                  <div className="flex w-full flex-col items-start justify-start border-b border-zinc-800 p-3" key={collection.id}>
                    <CollectionFolder collection={collection} />
                  </div>
                ))
              ) : (
                <EmptyCollections />
              )}
            </div>
          </div>
        );
      case "History":
        return (
          <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
            <div className="flex items-center justify-between border-b border-zinc-800 p-4">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-zinc-400">{currentWorkspace?.name}</span>
                <span className="text-zinc-600">›</span>
                <span className="text-sm font-medium">History</span>
              </div>
              <Clock className="size-4 text-zinc-400" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <RequestHistory workspaceId={currentWorkspace?.id} />
            </div>
          </div>
        );
      case "Share":
        return (
          <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
            <div className="border-b border-zinc-800 p-4 text-sm font-medium">Share workspace</div>
            <p className="p-4 text-sm text-zinc-400">
              Use the invite button in the header to invite members to this workspace.
            </p>
          </div>
        );
      case "Code": {
        const exported = activeRequestTab?.url.trim()
          ? formatCurlCommand({
              method: activeRequestTab.method,
              url: activeRequestTab.url,
              headers: activeRequestTab.headers,
              parameters: activeRequestTab.parameters,
              body: activeRequestTab.body,
              bodyContentType: activeRequestTab.bodyContentType,
            })
          : null;
        return (
          <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
            <div className="flex items-center justify-between border-b border-zinc-800 p-4">
              <span className="text-sm font-medium">cURL</span>
              {exported && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(exported.command);
                      toast.success("cURL copied to clipboard");
                    } catch {
                      toast.error("Could not copy cURL command");
                    }
                  }}
                >
                  <Copy className="size-4" />
                  Copy
                </Button>
              )}
            </div>
            {exported ? (
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                {exported.hasSensitiveHeaders && (
                  <p className="text-xs text-amber-400">
                    Includes Authorization or Cookie headers. Avoid sharing sensitive values.
                  </p>
                )}
                <pre className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-900 p-3 font-mono text-xs whitespace-pre-wrap break-all text-zinc-200">
                  {exported.command}
                </pre>
              </div>
            ) : (
              <p className="p-4 text-sm text-zinc-400">
                Open a request tab with a URL to export it as cURL.
              </p>
            )}
          </div>
        );
      }
      default:
        return <div className="p-4 text-zinc-400">Select a tab to view content</div>;
    }
  };

  return (
    <div className="flex h-full bg-zinc-900">
      <div className="flex w-12 flex-col items-center space-y-4 border-r border-zinc-800 bg-zinc-900 py-4">
        {sidebarItems.map((item) => (
          <button
            type="button"
            key={item.label}
            aria-label={item.label}
            title={item.label}
            onClick={() => setActiveTab(item.label)}
            className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
              activeTab === item.label
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300"
            }`}
          >
            <item.icon className="size-4" />
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-zinc-900">
        <div className={activeTab === "Environments" ? "h-full" : "hidden"}>
          <EnvironmentManager workspaceId={currentWorkspace?.id} />
        </div>
        <div className={activeTab === "Environments" ? "hidden" : "h-full"}>
          {renderTabContent()}
        </div>
      </div>

      <CreateCollection
        workspaceId={currentWorkspace?.id}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
};

export default TabbedSidebar;