"use client";

import { useState } from "react";
import { Bookmark, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Modal from "@/components/ui/modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCollections } from "@/modules/collections/hooks/collections";
import { useAddRequestToCollection, useSaveRequest } from "../hooks/request";
import { buildRequestConfig } from "../request-config";
import type { RequestTab } from "../store/useRequestStore";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

export default function SaveRequestButton({ tab, workspaceId, preferredCollectionId, iconOnly }: {
  tab: RequestTab;
  workspaceId?: string;
  preferredCollectionId?: string;
  iconOnly?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [collectionId, setCollectionId] = useState("");
  const { data: collections = [], isLoading: isLoadingCollections } = useCollections(workspaceId);
  const addRequest = useAddRequestToCollection(collectionId);
  const saveRequest = useSaveRequest(tab.requestId ?? "");
  const markTabSaved = useRequestPlaygroundStore((state) => state.markTabSaved);
  const isPending = addRequest.isPending || saveRequest.isPending;

  const openSaveDialog = () => {
    const preferredCollectionExists = collections.some((collection) => collection.id === preferredCollectionId);
    const tabCollectionExists = collections.some((collection) => collection.id === tab.collectionId);
    setCollectionId(
      preferredCollectionExists
        ? preferredCollectionId!
        : tabCollectionExists
          ? tab.collectionId!
          : collections[0]?.id ?? "",
    );
    setIsOpen(true);
  };

  const save = async () => {
    if (!workspaceId || !collectionId || !tab.url.trim()) return;

    const name = tab.title.trim() && tab.title !== "Untitled"
      ? tab.title.trim()
      : tab.url.trim() || "Untitled request";
    const requestConfig = buildRequestConfig({
      method: tab.method,
      headers: tab.headers,
      parameters: tab.parameters,
      body: tab.body,
      bodyContentType: tab.bodyContentType,
    });
    const value = {
      name,
      method: tab.method,
      url: tab.url.trim(),
      body: tab.body,
      headers: JSON.stringify(requestConfig.headersForSave),
      parameters: tab.parameters,
      collectionId,
    };

    try {
      const request = tab.requestId
        ? await saveRequest.mutateAsync(value)
        : await addRequest.mutateAsync(value);
      markTabSaved(tab.id, request.id, collectionId, name);
      toast.success("Request saved");
      setIsOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save request");
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={iconOnly ? "icon-sm" : "default"}
        onClick={openSaveDialog}
        disabled={!workspaceId || !tab.url.trim() || isLoadingCollections}
        aria-label={iconOnly ? `Save request to collection` : undefined}
        title={iconOnly ? "Save current request to this collection" : undefined}
      >
        {iconOnly ? <Plus className="size-4" /> : <><Bookmark className="size-4" />Save</>}
      </Button>
      <Modal
        title="Save request"
        description="Choose a collection for this request."
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSubmit={save}
        submitText={isPending ? "Saving..." : "Save"}
      >
        {collections.length > 0 ? (
          <Select value={collectionId} onValueChange={setCollectionId}>
            <SelectTrigger className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-left">
              <SelectValue placeholder="Choose a collection" />
            </SelectTrigger>
            <SelectContent>
              {collections.map((collection) => (
                <SelectItem key={collection.id} value={collection.id}>{collection.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <p className="text-sm text-zinc-400">Create a collection in the sidebar before saving a request.</p>
        )}
      </Modal>
    </>
  );
}
