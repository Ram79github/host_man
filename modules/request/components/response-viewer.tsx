"use client";

import { useState } from "react";
import Editor from "@monaco-editor/react";
import { Copy, Clock, HardDrive } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ResponseData = {
  success: boolean;
  requestRun: {
    id: string;
    status?: number;
    statusText?: string;
    headers?: Record<string, string>;
    body?: string | null;
    durationMs?: number;
  };
  result?: {
    status?: number;
    statusText?: string;
    duration?: number;
    size?: number;
  };
};

export default function ResponseViewer({ responseData }: { responseData: ResponseData }) {
  const [tab, setTab] = useState("json");
  const status = responseData.result?.status ?? responseData.requestRun.status ?? 0;
  const statusText = responseData.result?.statusText ?? responseData.requestRun.statusText ?? "";
  const duration = responseData.result?.duration ?? responseData.requestRun.durationMs ?? 0;
  const rawBody = String(responseData.requestRun.body ?? "");
  let formatted = rawBody;
  try { formatted = JSON.stringify(JSON.parse(rawBody), null, 2); } catch {}

  const copy = async (value: string) => {
    await navigator.clipboard?.writeText(value);
    toast.success("Copied to clipboard");
  };

  const statusColor = status >= 200 && status < 300 ? "text-green-400" : status >= 400 ? "text-red-400" : "text-yellow-400";

  return (
    <Card className="mt-4 overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Response</CardTitle>
          <div className="flex items-center gap-5 text-sm">
            <span>Status: <strong className={statusColor}>{status} {statusText}</strong></span>
            <span className="flex items-center gap-1 text-zinc-400"><Clock className="size-4" /> {duration} ms</span>
            <span className="flex items-center gap-1 text-zinc-400"><HardDrive className="size-4" /> {responseData.result?.size ?? 0} B</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="ml-4 mt-2">
            <TabsTrigger value="json">JSON</TabsTrigger>
            <TabsTrigger value="raw">Raw</TabsTrigger>
            <TabsTrigger value="headers">Headers</TabsTrigger>
          </TabsList>
          <TabsContent value="json" className="relative h-80">
            <Button variant="ghost" size="icon" className="absolute right-3 top-3 z-10" onClick={() => copy(formatted)}><Copy /></Button>
            <Editor height="100%" defaultLanguage="json" value={formatted} theme="vs-dark" options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14 }} />
          </TabsContent>
          <TabsContent value="raw" className="relative h-80">
            <Button variant="ghost" size="icon" className="absolute right-3 top-3 z-10" onClick={() => copy(rawBody)}><Copy /></Button>
            <Editor height="100%" defaultLanguage="plaintext" value={rawBody} theme="vs-dark" options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14 }} />
          </TabsContent>
          <TabsContent value="headers" className="h-80 overflow-auto p-4">
            {Object.entries(responseData.requestRun.headers ?? {}).map(([key, value]) => (
              <div key={key} className="flex justify-between border-b border-zinc-800 py-2 text-sm">
                <span className="font-medium text-blue-300">{key}</span>
                <span className="max-w-[70%] break-all text-zinc-300">{value}</span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
