"use client";

import type { ReactNode } from "react";

export default function Modal({
  title,
  description,
  isOpen,
  onClose,
  onSubmit,
  submitText,
  submitVariant,
  children,
}: {
  title: string;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void | Promise<void>;
  submitText?: string;
  submitVariant?: string;
  children?: ReactNode;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border bg-background p-4 shadow-lg">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
        <div className="mt-4">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="rounded border px-3 py-2 text-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="rounded bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={onSubmit}>
            {submitText ?? "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
