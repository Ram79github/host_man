"use client";

import { Plus, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type KeyValueRow = { key: string; value: string; enabled: boolean };

export default function KeyValueForm({
  value,
  onChange,
  keyPlaceholder,
  valuePlaceholder,
}: {
  value: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  keyPlaceholder: string;
  valuePlaceholder: string;
}) {
  const update = (index: number, patch: Partial<KeyValueRow>) => {
    onChange(value.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row));
  };

  return (
    <div className="space-y-2">
      {value.map((row, index) => {
        const disabledClass = row.enabled ? "" : "opacity-50 line-through";
        return (
          <div
            key={index}
            data-disabled={!row.enabled || undefined}
            title={row.enabled ? undefined : "Disabled (skipped when sending)"}
            className="grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-2"
          >
            <input
              type="checkbox"
              checked={row.enabled}
              aria-label={row.enabled ? `Disable ${row.key || "row"}` : `Enable ${row.key || "row"}`}
              onChange={(event) => update(index, { enabled: event.target.checked })}
              className="size-4 accent-indigo-500"
            />
            <Input
              value={row.key}
              onChange={(event) => update(index, { key: event.target.value })}
              placeholder={keyPlaceholder}
              className={disabledClass}
            />
            <Input
              value={row.value}
              onChange={(event) => update(index, { value: event.target.value })}
              placeholder={valuePlaceholder}
              className={disabledClass}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${row.key || "row"}`}
              onClick={() => onChange(value.filter((_, rowIndex) => rowIndex !== index))}
            >
              <Trash className="text-zinc-500" />
            </Button>
          </div>
        );
      })}
      <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...value, { key: "", value: "", enabled: true }])}>
        <Plus /> Add row
      </Button>
    </div>
  );
}
