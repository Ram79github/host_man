"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import KeyValueForm, { KeyValueRow } from "./key-value-form";
import type { RequestTab } from "../store/useRequestStore";
import { GenerateRequestBodyButton } from "./ai-request-actions";

const BODY_CONTENT_TYPES = [
  "application/json",
  "application/x-www-form-urlencoded",
  "text/plain",
  "application/xml",
];

function parseRows(value?: string): KeyValueRow[] {
  try {
    const stored: unknown = value ? JSON.parse(value) : [];
    const rows = Array.isArray(stored)
      ? stored.map((row) => {
          if (typeof row !== "object" || row === null) return null;
          return {
            key: "key" in row && typeof row.key === "string" ? row.key : "",
            value: "value" in row && typeof row.value === "string" ? row.value : "",
            enabled: !("enabled" in row) || row.enabled !== false,
          };
        }).filter((row): row is KeyValueRow => row !== null)
      : typeof stored === "object" && stored !== null
        ? Object.entries(stored).flatMap(([key, rawValue]) =>
            (Array.isArray(rawValue) ? rawValue : [rawValue]).map((rowValue) => ({
              key,
              value: typeof rowValue === "string" ? rowValue : String(rowValue ?? ""),
              enabled: true,
            })),
          )
        : [];
    const parsedRows = rows;
    return parsedRows.length ? parsedRows : [{ key: "", value: "", enabled: true }];
  } catch {
    return [{ key: "", value: "", enabled: true }];
  }
}

export default function RequestEditorArea({ tab, updateTab }: {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
}) {
  const [bodyPrompt, setBodyPrompt] = useState("");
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
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label htmlFor="request-body-content-type" className="text-sm text-zinc-400">Body content type</label>
          <Select
            value={BODY_CONTENT_TYPES.includes(tab.bodyContentType ?? "application/json")
              ? tab.bodyContentType ?? "application/json"
              : "custom"}
            onValueChange={(value) => updateTab(tab.id, {
              bodyContentType: value === "custom" ? "" : value,
            })}
          >
            <SelectTrigger id="request-body-content-type" className="w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="application/json">JSON</SelectItem>
              <SelectItem value="application/x-www-form-urlencoded">Form URL Encoded</SelectItem>
              <SelectItem value="text/plain">Text</SelectItem>
              <SelectItem value="application/xml">XML</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
          {!BODY_CONTENT_TYPES.includes(tab.bodyContentType ?? "application/json") && (
            <Input
              value={tab.bodyContentType ?? ""}
              onChange={(event) => updateTab(tab.id, { bodyContentType: event.target.value })}
              placeholder="Custom content type"
              aria-label="Custom body content type"
              className="min-w-48 flex-1"
            />
          )}
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <Input
            value={bodyPrompt}
            onChange={(event) => setBodyPrompt(event.target.value)}
            placeholder="Describe the JSON body you need"
            aria-label="Request body generation prompt"
            className="min-w-48 flex-1"
          />
          <GenerateRequestBodyButton
            tab={tab}
            prompt={bodyPrompt}
            onGenerated={(body) => updateTab(tab.id, { body })}
          />
        </div>
        <Textarea value={tab.body ?? ""} onChange={(event) => updateTab(tab.id, { body: event.target.value })} placeholder={'{\n  "key": "value"\n}'} className="min-h-64 font-mono" />
      </TabsContent>
    </Tabs>
  );
}
