"use client";

import { useState } from "react";
import { Terminal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Modal from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { parseCurlCommand } from "../curl";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

export default function CurlImportModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const addTab = useRequestPlaygroundStore((state) => state.addTab);
  const updateTab = useRequestPlaygroundStore((state) => state.updateTab);

  const importCurl = () => {
    const parsed = parseCurlCommand(input);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    addTab();
    const activeTabId = useRequestPlaygroundStore.getState().activeTabId;
    if (activeTabId) {
      updateTab(activeTabId, {
        title: parsed.request.url,
        method: parsed.request.method,
        url: parsed.request.url,
        headers: JSON.stringify(parsed.request.headers),
        body: parsed.request.body,
        bodyContentType: parsed.request.bodyContentType,
      });
    }

    if (parsed.warnings.length > 0) {
      toast.warning(parsed.warnings.join(" "));
    } else {
      toast.success("cURL command imported");
    }

    setInput("");
    setError("");
    setIsOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          setError("");
          setIsOpen(true);
        }}
      >
        <Terminal className="size-4" />
        Import cURL
      </Button>
      <Modal
        title="Import from cURL"
        description="Paste a cURL command to create a new request tab. It is parsed locally and never executed."
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSubmit={importCurl}
        submitText="Import"
      >
        <div className="space-y-2">
          <Textarea
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (error) setError("");
            }}
            placeholder={'curl -X POST https://api.example.com/items \\\n  -H "Content-Type: application/json" \\\n  --data-raw \'{"name":"demo"}\''}
            aria-label="cURL command"
            className="min-h-40 font-mono text-xs"
          />
          {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        </div>
      </Modal>
    </>
  );
}
