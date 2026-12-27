import { ChevronDown, ChevronRight, Folder, Plus } from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useGetAllRequestFromCollection } from "@/modules/request/hooks/request";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";

export default function CollectionFolder({ collection }: { collection: { id: string; name?: string } }) {
  const [open, setOpen] = useState(true);
  const { data: requests = [], isLoading } = useGetAllRequestFromCollection(collection.id);
  const openRequestTab = useRequestPlaygroundStore((state) => state.openRequestTab);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="w-full">
      <div className="flex w-full items-center gap-2 rounded px-1 py-1.5 hover:bg-zinc-900">
        <CollapsibleTrigger className="flex flex-1 items-center gap-2 text-left">
          {open ? <ChevronDown className="size-4 text-zinc-500" /> : <ChevronRight className="size-4 text-zinc-500" />}
          <Folder className="size-4 text-zinc-400" />
          <span className="truncate text-sm font-medium">{collection.name ?? "Collection"}</span>
        </CollapsibleTrigger>
        <Plus className="size-4 cursor-pointer text-zinc-500 hover:text-indigo-400" />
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
  );
}
