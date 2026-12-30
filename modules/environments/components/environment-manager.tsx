"use client";

import { useEffect, useState } from "react";
import { Braces, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import KeyValueForm, { type KeyValueRow } from "@/modules/request/components/key-value-form";
import { useWorkspaceStore } from "@/modules/layout/store";
import {
  useCreateEnvironment,
  useDeleteEnvironment,
  useEnvironments,
  useUpdateEnvironment,
} from "../hooks/useEnvironments";

const NO_ENVIRONMENT = "no-environment";

type EnvironmentDraft = { name: string; rows: KeyValueRow[] };

function createDraft(environment: { name: string; values: Record<string, string> }): EnvironmentDraft {
  return {
    name: environment.name,
    rows: Object.entries(environment.values).map(([key, value]) => ({ key, value, enabled: true })),
  };
}

export default function EnvironmentManager({ workspaceId }: { workspaceId?: string }) {
  const activeEnvironment = useWorkspaceStore((state) => state.activeEnvironment);
  const setActiveEnvironment = useWorkspaceStore((state) => state.setActiveEnvironment);
  const { data: environments = [], isLoading, isFetching, isError, error, refetch } = useEnvironments(workspaceId);
  const createEnvironment = useCreateEnvironment(workspaceId);
  const updateEnvironment = useUpdateEnvironment(workspaceId);
  const deleteEnvironment = useDeleteEnvironment(workspaceId);
  const [newName, setNewName] = useState("");
  const [drafts, setDrafts] = useState<Record<string, EnvironmentDraft>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedEnvironment = environments.find((environment) =>
    environment.id === activeEnvironment?.id && environment.workspaceId === workspaceId);
  const draft = selectedEnvironment
    ? drafts[selectedEnvironment.id] ?? createDraft(selectedEnvironment)
    : null;
  const isDirty = selectedEnvironment && draft
    ? JSON.stringify(draft) !== JSON.stringify(createDraft(selectedEnvironment))
    : false;

  useEffect(() => {
    if (activeEnvironment && activeEnvironment.workspaceId === workspaceId && !selectedEnvironment && !isLoading && !isFetching) {
      setActiveEnvironment(null);
    }
  }, [activeEnvironment, isFetching, isLoading, selectedEnvironment, setActiveEnvironment, workspaceId]);

  const updateDraft = (patch: Partial<EnvironmentDraft>) => {
    if (!selectedEnvironment) return;
    setDrafts((current) => ({
      ...current,
      [selectedEnvironment.id]: {
        ...(current[selectedEnvironment.id] ?? createDraft(selectedEnvironment)),
        ...patch,
      },
    }));
  };

  const create = async () => {
    try {
      const environment = await createEnvironment.mutateAsync(newName);
      setActiveEnvironment(environment);
      setNewName("");
      setConfirmDelete(false);
      toast.success("Environment created");
    } catch (createError) {
      toast.error(createError instanceof Error ? createError.message : "Could not create environment");
    }
  };

  const save = async () => {
    if (!selectedEnvironment || !draft) return;
    const values: Record<string, string> = {};
    for (const row of draft.rows) {
      const key = row.key.trim();
      if (!row.enabled || (!key && !row.value)) continue;
      if (!key) {
        toast.error("Every environment value needs a variable name");
        return;
      }
      if (["__proto__", "prototype", "constructor"].includes(key)) {
        toast.error(`"${key}" is not a valid variable name`);
        return;
      }
      if (Object.hasOwn(values, key)) {
        toast.error(`Variable "${key}" is duplicated`);
        return;
      }
      values[key] = row.value;
    }

    try {
      const environment = await updateEnvironment.mutateAsync({
        id: selectedEnvironment.id,
        name: draft.name,
        values,
      });
      setDrafts((current) => ({ ...current, [environment.id]: createDraft(environment) }));
      setActiveEnvironment(environment);
      toast.success("Environment saved");
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Could not save environment");
    }
  };

  const remove = async () => {
    if (!selectedEnvironment) return;
    try {
      await deleteEnvironment.mutateAsync(selectedEnvironment.id);
      setDrafts((current) => {
        const next = { ...current };
        delete next[selectedEnvironment.id];
        return next;
      });
      setActiveEnvironment(null);
      setConfirmDelete(false);
      toast.success("Environment deleted");
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete environment");
    }
  };

  if (!workspaceId) {
    return <div className="p-5 text-sm text-zinc-400">Select a workspace to manage environments.</div>;
  }

  if (isLoading) {
    return <div className="flex h-full items-center justify-center"><LoaderCircle className="size-5 animate-spin text-indigo-400" /></div>;
  }

  if (isError) {
    return (
      <div className="space-y-3 p-5 text-sm">
        <p className="text-red-400">Could not load environments.</p>
        <p className="wrap-break-word text-xs text-zinc-500">{error instanceof Error ? error.message : "Unknown error"}</p>
        <Button type="button" variant="outline" onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }

  return (
    <section className="flex h-full min-h-0 flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 p-4">
        <div className="flex items-center gap-2">
          <Braces className="size-4 text-indigo-400" />
          <h2 className="text-sm font-medium">Environments</h2>
        </div>
        <p className="mt-2 text-xs text-zinc-500">Use {"{{VARIABLE}}"} in request URLs, headers, parameters, or bodies.</p>
      </header>

      <div className="space-y-3 border-b border-zinc-800 p-4">
        <label className="text-xs text-zinc-400" htmlFor="active-environment">Active environment</label>
        <Select
          value={selectedEnvironment?.id ?? NO_ENVIRONMENT}
          onValueChange={(id) => {
            setConfirmDelete(false);
            setActiveEnvironment(id === NO_ENVIRONMENT
              ? null
              : environments.find((environment) => environment.id === id) ?? null);
          }}
        >
          <SelectTrigger id="active-environment" className="w-full border border-zinc-700 bg-zinc-900">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_ENVIRONMENT}>No environment</SelectItem>
            {environments.map((environment) => (
              <SelectItem key={environment.id} value={environment.id}>{environment.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-2 border-b border-zinc-800 p-4">
        <Input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && newName.trim() && !createEnvironment.isPending) void create();
          }}
          placeholder="New environment name"
          aria-label="New environment name"
        />
        <Button type="button" onClick={create} disabled={!newName.trim() || createEnvironment.isPending} aria-label="Create environment">
          {createEnvironment.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
        </Button>
      </div>

      {environments.length === 0 ? (
        <div className="m-auto max-w-64 space-y-2 p-6 text-center">
          <Braces className="mx-auto size-8 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">No environments yet</p>
          <p className="text-xs text-zinc-500">Create one to switch between local, staging, or production values.</p>
        </div>
      ) : selectedEnvironment ? (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {isDirty && <p className="text-xs text-amber-400">Unsaved changes</p>}
          <Input
            value={draft?.name ?? ""}
            onChange={(event) => updateDraft({ name: event.target.value })}
            aria-label="Environment name"
          />
          <KeyValueForm
            value={draft?.rows ?? []}
            onChange={(rows) => updateDraft({ rows })}
            keyPlaceholder="Variable"
            valuePlaceholder="Value"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={save} disabled={!isDirty || updateEnvironment.isPending}>
              {updateEnvironment.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
              Save changes
            </Button>
            {!confirmDelete ? (
              <Button type="button" variant="outline" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" /> Delete
              </Button>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
                <Button type="button" variant="destructive" onClick={remove} disabled={deleteEnvironment.isPending}>
                  {deleteEnvironment.isPending ? <LoaderCircle className="size-4 animate-spin" /> : "Confirm delete"}
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="m-auto p-6 text-center text-sm text-zinc-500">Select an environment or create a new one.</p>
      )}
    </section>
  );
}
