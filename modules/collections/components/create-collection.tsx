"use client";

import { useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { useCreateCollection } from "../hooks/collections";

export default function CreateCollection({
  workspaceId,
  isModalOpen,
  setIsModalOpen,
}: {
  workspaceId?: string;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const createCollection = useCreateCollection(workspaceId ?? "");

  const submit = async () => {
    if (!workspaceId || !name.trim()) return;
    try {
      await createCollection.mutateAsync(name.trim());
      toast.success("Collection created");
      setName("");
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create collection");
    }
  };

  return (
    <Modal
      title="Create collection"
      description="Organize saved requests in this workspace."
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      onSubmit={submit}
      submitText="Create"
    >
      <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Collection name" autoFocus />
    </Modal>
  );
}
