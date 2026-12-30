"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import KeyValueForm, { KeyValueRow } from "./key-value-form";
import type { RequestTab } from "../store/useRequestStore";
import { GenerateRequestBodyButton } from "./ai-request-actions";
import { applyAuthToHeaders, parseAuthFromHeaders, type AuthConfig } from "../auth";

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
  const [showAuthSecret, setShowAuthSecret] = useState(false);
  const auth = parseAuthFromHeaders(tab.headers);
  const updateAuth = (nextAuth: AuthConfig) => {
    updateTab(tab.id, { headers: applyAuthToHeaders(tab.headers, nextAuth) });
  };
  const updateRows = (field: "headers" | "parameters", rows: KeyValueRow[]) => {
    updateTab(tab.id, { [field]: JSON.stringify(rows.filter((row) => row.key || row.value)) });
  };

  return (
    <Tabs defaultValue="parameters" className="mt-4 rounded-md bg-zinc-900 p-4">
      <TabsList>
        <TabsTrigger value="parameters">Parameters</TabsTrigger>
        <TabsTrigger value="headers">Headers</TabsTrigger>
        <TabsTrigger value="auth">Auth</TabsTrigger>
        <TabsTrigger value="body">Body</TabsTrigger>
      </TabsList>
      <TabsContent value="parameters">
        <KeyValueForm value={parseRows(tab.parameters)} onChange={(rows) => updateRows("parameters", rows)} keyPlaceholder="Parameter name" valuePlaceholder="Parameter value" />
      </TabsContent>
      <TabsContent value="headers">
        <KeyValueForm value={parseRows(tab.headers)} onChange={(rows) => updateRows("headers", rows)} keyPlaceholder="Header name" valuePlaceholder="Header value" />
      </TabsContent>
      <TabsContent value="auth">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="request-auth-type" className="text-sm text-zinc-400">Auth type</label>
            <Select
              value={auth.type}
              onValueChange={(value) => {
                setShowAuthSecret(false);
                if (value === "bearer") updateAuth({ type: "bearer", token: "" });
                else if (value === "basic") updateAuth({ type: "basic", username: "", password: "" });
                else updateAuth({ type: "none" });
              }}
            >
              <SelectTrigger id="request-auth-type" className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No auth</SelectItem>
                <SelectItem value="bearer">Bearer token</SelectItem>
                <SelectItem value="basic">Basic auth</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {auth.type === "none" && (
            <p className="text-xs text-zinc-500">
              No Authorization header will be added by this tab.
            </p>
          )}
          {auth.type === "bearer" && (
            <div className="space-y-2">
              <label htmlFor="request-auth-token" className="text-xs text-zinc-400">Token</label>
              <div className="flex items-center gap-2">
                <Input
                  id="request-auth-token"
                  type={showAuthSecret ? "text" : "password"}
                  value={auth.token}
                  onChange={(event) => updateAuth({ type: "bearer", token: event.target.value })}
                  placeholder="{{API_TOKEN}} or paste token"
                  autoComplete="off"
                  className="min-w-0 flex-1 font-mono"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowAuthSecret((current) => !current)}
                  aria-label={showAuthSecret ? "Hide token" : "Show token"}
                >
                  {showAuthSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
              <p className="text-xs text-zinc-500">
                Stored in the Authorization header. Supports {"{{TOKEN}}"} environment variables. Saved requests are visible to workspace viewers.
              </p>
            </div>
          )}
          {auth.type === "basic" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="request-auth-username" className="text-xs text-zinc-400">Username</label>
                <Input
                  id="request-auth-username"
                  type="text"
                  value={auth.username}
                  onChange={(event) => updateAuth({ type: "basic", username: event.target.value, password: auth.password })}
                  placeholder="Username"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="request-auth-password" className="text-xs text-zinc-400">Password</label>
                <div className="flex items-center gap-2">
                  <Input
                    id="request-auth-password"
                    type={showAuthSecret ? "text" : "password"}
                    value={auth.password}
                    onChange={(event) => updateAuth({ type: "basic", username: auth.username, password: event.target.value })}
                    placeholder="Password"
                    autoComplete="off"
                    className="min-w-0 flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowAuthSecret((current) => !current)}
                    aria-label={showAuthSecret ? "Hide password" : "Show password"}
                  >
                    {showAuthSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-zinc-500">
                Encoded as Base64 in the Authorization header. {"{{VAR}}"} placeholders are encoded literally, not interpolated.
              </p>
            </div>
          )}
        </div>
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
