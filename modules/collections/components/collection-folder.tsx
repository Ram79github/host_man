import { ChevronDown, ChevronRight, Folder, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Modal from "@/components/ui/modal";
import { useDeleteCollection, useEditCollection } from "../hooks/collections";
import { useGetAllRequestFromCollection } from "@/modules/request/hooks/request";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import SaveRequestButton from "@/modules/request/components/save-request-button";

export default function CollectionFolder({ collection }: {
  collection: { id: string; name: string; workspaceId: string };
}) {
  const [open, setOpen] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(collection.name);
  const { data: requests = [], isLoading } = useGetAllRequestFromCollection(collection.id);
  const tabs = useRequestPlaygroundStore((state) => state.tabs);
  const activeTabId = useRequestPlaygroundStore((state) => state.activeTabId);
  const openRequestTab = useRequestPlaygroundStore((state) => state.openRequestTab);
  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const editCollection = useEditCollection(collection.id);
  const deleteCollection = useDeleteCollection(collection.id);

  const saveName = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Collection name is required");
      return;
    }

    try {
      await editCollection.mutateAsync(trimmedName);
      toast.success("Collection renamed");
      setIsEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not rename collection");
    }
  };

  const removeCollection = async () => {
    if (!window.confirm(`Delete "${collection.name}" and its saved requests?`)) return;

    try {
      await deleteCollection.mutateAsync();
      toast.success("Collection deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete collection");
    }
  };

  return (
    <>
      <Collapsible open={open} onOpenChange={setOpen} className="w-full">
        <div className="flex w-full items-center gap-1 rounded px-1 py-1.5 hover:bg-zinc-900">
          <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 text-left">
            {open ? <ChevronDown className="size-4 shrink-0 text-zinc-500" /> : <ChevronRight className="size-4 shrink-0 text-zinc-500" />}
            <Folder className="size-4 shrink-0 text-zinc-400" />
            <span className="truncate text-sm font-medium">{collection.name}</span>
          </CollapsibleTrigger>
          <div className="flex shrink-0 items-center">
            {activeTab && (
              <SaveRequestButton
                tab={activeTab}
                workspaceId={collection.workspaceId}
                preferredCollectionId={collection.id}
                iconOnly
              />
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Rename ${collection.name}`}
              title="Rename collection"
              onClick={() => {
                setName(collection.name);
                setIsEditing(true);
              }}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${collection.name}`}
              title="Delete collection"
              onClick={removeCollection}
            >
              <Trash2 className="size-3.5 text-red-400" />
            </Button>
          </div>
        </div>
        <CollapsibleContent className="ml-7 border-l border-zinc-800 pl-3">
          {isLoading ? (
            <div className="py-2 text-xs text-zinc-500">Loading requests...</div>
          ) : requests.length === 0 ? (
            <div className="py-2 text-xs italic text-zinc-500">No requests yet</div>
          ) : requests.map((request) => (
            <button
              key={request.id}
              type="button"
              onClick={() => openRequestTab(request)}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-zinc-900"
            >
              <span className="w-12 text-xs font-bold text-green-400">{request.method}</span>
              <span className="truncate text-sm text-zinc-300">{request.name || request.url}</span>
            </button>
          ))}
        </CollapsibleContent>
      </Collapsible>
      <Modal
        title="Rename collection"
        description="Choose a new name for this collection."
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        onSubmit={saveName}
        submitText={editCollection.isPending ? "Saving..." : "Save"}
      >
        <Input value={name} onChange={(event) => setName(event.target.value)} autoFocus />
      </Modal>
    </>
  );
}
