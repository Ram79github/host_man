"use client";

import { Send } from "lucide-react";
import { toast } from "sonner";
import { REST_METHOD } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRunDirectRequest } from "../hooks/request";
import type { RequestTab } from "../store/useRequestStore";

function parseKeyValues(value?: string) {
  try {
    const items = value ? JSON.parse(value) : [];
    return items.filter((item: any) => item.enabled !== false && item.key).reduce((result: Record<string, string>, item: any) => {
      result[item.key] = item.value;
      return result;
    }, {});
  } catch {
    return {};
  }
}

export default function RequestBar({ tab, updateTab }: {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
}) {
  const runRequest = useRunDirectRequest();

  const send = async () => {
    try {
      await runRequest.mutateAsync({
        method: tab.method as REST_METHOD,
        url: tab.url,
        headers: parseKeyValues(tab.headers),
        parameters: parseKeyValues(tab.parameters),
        body: tab.body,
      });
      toast.success("Request sent");
    } catch {
      toast.error("Failed to send request");
    }
  };

  const colors: Record<string, string> = {
    GET: "text-green-400",
    POST: "text-blue-400",
    PUT: "text-yellow-400",
    PATCH: "text-orange-400",
    DELETE: "text-red-400",
  };

  return (
    <div className="flex w-full items-center gap-2 rounded-md bg-zinc-900 p-2">
      <Select value={tab.method} onValueChange={(method) => updateTab(tab.id, { method })}>
        <SelectTrigger className={`w-28 ${colors[tab.method] ?? "text-zinc-300"}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
            <SelectItem key={method} value={method} className={colors[method]}>{method}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input value={tab.url} onChange={(event) => updateTab(tab.id, { url: event.target.value })} placeholder="Enter request URL" className="flex-1" />
      <Button onClick={send} disabled={runRequest.isPending || !tab.url.trim()} className="bg-indigo-500 text-white hover:bg-indigo-600">
        <Send /> {runRequest.isPending ? "Sending..." : "Send"}
      </Button>
    </div>
  );
}
