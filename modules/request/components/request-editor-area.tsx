"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import KeyValueForm, { KeyValueRow } from "./key-value-form";
import type { RequestTab } from "../store/useRequestStore";

function parseRows(value?: string): KeyValueRow[] {
  try {
    const rows = value ? JSON.parse(value) : [];
    return rows.length ? rows.map((row: any) => ({ key: row.key ?? "", value: row.value ?? "", enabled: row.enabled !== false })) : [{ key: "", value: "", enabled: true }];
  } catch {
    return [{ key: "", value: "", enabled: true }];
  }
}

export default function RequestEditorArea({ tab, updateTab }: {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
}) {
  const updateRows = (field: "headers" | "parameters", rows: KeyValueRow[]) => {
    updateTab(tab.id, { [field]: JSON.stringify(rows.filter((row) => row.key || row.value)) });
  };

  return (
    <Tabs defaultValue="parameters" className="mt-4 rounded-md bg-zinc-900 p-4">
      <TabsList>
        <TabsTrigger value="parameters">Parameters</TabsTrigger>
        <TabsTrigger value="headers">Headers</TabsTrigger>
        <TabsTrigger value="body">Body</TabsTrigger>
      </TabsList>
      <TabsContent value="parameters">
        <KeyValueForm value={parseRows(tab.parameters)} onChange={(rows) => updateRows("parameters", rows)} keyPlaceholder="Parameter name" valuePlaceholder="Parameter value" />
      </TabsContent>
      <TabsContent value="headers">
        <KeyValueForm value={parseRows(tab.headers)} onChange={(rows) => updateRows("headers", rows)} keyPlaceholder="Header name" valuePlaceholder="Header value" />
      </TabsContent>
      <TabsContent value="body">
        <Textarea value={tab.body ?? ""} onChange={(event) => updateTab(tab.id, { body: event.target.value })} placeholder={'{\n  "key": "value"\n}'} className="min-h-64 font-mono" />
      </TabsContent>
    </Tabs>
  );
}
