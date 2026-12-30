"use client";

import { LoaderCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { REST_METHOD } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRunDirectRequest } from "../hooks/request";
import { buildRequestConfig } from "../request-config";
import { getTabState, useRequestPlaygroundStore, type RequestTab } from "../store/useRequestStore";
import { SuggestRequestNameButton } from "./ai-request-actions";
import type { ActiveEnvironment } from "@/modules/environments/types";

export default function RequestBar({ tab, updateTab, activeEnvironment }: {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
  activeEnvironment: ActiveEnvironment | null;
}) {
  const runRequest = useRunDirectRequest();
  const isLoading = useRequestPlaygroundStore(
    (state) => getTabState(state.tabStates, tab.id).isLoading,
  );

  const send = async () => {
    if (isLoading) return;
    try {
      const requestConfig = buildRequestConfig({
        method: tab.method,
        headers: tab.headers,
        parameters: tab.parameters,
        body: tab.body,
        bodyContentType: tab.bodyContentType,
      });
      const response = await runRequest.mutateAsync({
        tabId: tab.id,
        method: tab.method,
        url: tab.url,
        headers: requestConfig.headers,
        parameters: requestConfig.params,
        body: requestConfig.data,
        requestId: tab.requestId,
        environmentValues: activeEnvironment?.values,
      });
      if (response.success && !("error" in (response.result ?? {}))) {
        toast.success("Request sent");
      } else {
        toast.error(
          response.result && "error" in response.result
            ? response.result.error
            : response.requestRun.statusText || "Request failed",
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send request");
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
    <div className="flex w-full flex-col gap-2 rounded-md bg-zinc-900 p-2">
      <div className="flex min-w-0 items-center gap-2">
        <Select
          value={tab.method}
          onValueChange={(method) => {
            const selectedMethod = Object.values(REST_METHOD).find((value) => value === method);
            if (selectedMethod) updateTab(tab.id, { method: selectedMethod });
          }}
        >
          <SelectTrigger className={`w-28 shrink-0 ${colors[tab.method] ?? "text-zinc-300"}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(REST_METHOD).map((method) => (
              <SelectItem key={method} value={method} className={colors[method]}>{method}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={tab.url}
          onChange={(event) => updateTab(tab.id, { url: event.target.value })}
          placeholder="Enter request URL"
          className="min-w-0 flex-1"
        />
      </div>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-400" title="Use {{VARIABLE}} placeholders in request fields">
          {activeEnvironment ? `Env: ${activeEnvironment.name}` : "No environment"}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <SuggestRequestNameButton tab={tab} updateTab={updateTab} />
          <Button
            type="button"
            onClick={send}
            disabled={isLoading || !tab.url.trim()}
            className="shrink-0 bg-indigo-500 text-white hover:bg-indigo-600"
          >
            {isLoading
              ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              : <Send className="size-4" aria-hidden="true" />}
            {isLoading ? "Sending..." : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
