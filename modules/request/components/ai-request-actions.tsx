"use client";

import { useState } from "react";
import { LoaderCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { RequestTab } from "../store/useRequestStore";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requestAI(input: object) {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The AI service returned an invalid response.");
  }

  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === "string"
      ? result.error
      : "AI request failed.";
    throw new Error(message);
  }
  return result;
}

export function SuggestRequestNameButton({
  tab,
  updateTab,
}: {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const suggestNames = async () => {
    setIsLoading(true);
    setSuggestions([]);
    try {
      const result = await requestAI({
        action: "suggest-names",
        request: {
          method: tab.method,
          url: tab.url,
          body: tab.body,
        },
      });
      const names = isRecord(result) && Array.isArray(result.suggestions)
        ? result.suggestions.filter((name): name is string => typeof name === "string")
        : [];
      if (names.length !== 3) throw new Error("AI did not return three name suggestions.");
      setSuggestions(names);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not suggest request names.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <Button type="button" variant="outline" onClick={suggestNames} disabled={isLoading}>
        {isLoading ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        Suggest name
      </Button>
      {suggestions.length > 0 && (
        <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-md border border-zinc-700 bg-zinc-950 p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-medium text-zinc-400">Choose a request name</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSuggestions([])}
              aria-label="Close name suggestions"
            >
              <X className="size-3" />
            </Button>
          </div>
          {suggestions.map((name, index) => (
            <button
              key={`${index}-${name}`}
              type="button"
              onClick={() => {
                updateTab(tab.id, { title: name });
                setSuggestions([]);
              }}
              className="w-full rounded px-2 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-800"
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function GenerateRequestBodyButton({
  tab,
  prompt,
  onGenerated,
}: {
  tab: RequestTab;
  prompt: string;
  onGenerated: (body: string) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);

  const generateBody = async () => {
    setIsLoading(true);
    try {
      const result = await requestAI({
        action: "generate-body",
        prompt,
        method: tab.method,
        url: tab.url,
      });
      if (!isRecord(result) || !isRecord(result.body)) {
        throw new Error("AI did not return a JSON object.");
      }
      onGenerated(JSON.stringify(result.body, null, 2));
      toast.success("Request body generated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate request body.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button type="button" variant="outline" onClick={generateBody} disabled={isLoading || !prompt.trim()}>
      {isLoading ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
      Generate body
    </Button>
  );
}
