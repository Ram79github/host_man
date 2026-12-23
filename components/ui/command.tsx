"use client";

import * as React from "react";
import { cn } from "cn";

export function Command({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn(className)} {...props} />;
}

export function CommandDialog({
  open,
  children,
}: React.PropsWithChildren<{ open: boolean; onOpenChange: (open: boolean) => void }>) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-24">
      <div className="w-full max-w-lg rounded-lg border border-zinc-800">{children}</div>
    </div>
  );
}

export function CommandInput(props: React.ComponentProps<"input">) {
  return <input {...props} />;
}

export function CommandList(props: React.ComponentProps<"div">) {
  return <div {...props} />;
}

export function CommandEmpty(props: React.ComponentProps<"div">) {
  return <div {...props} />;
}

export function CommandGroup(props: React.ComponentProps<"div">) {
  return <div {...props} />;
}

export function CommandItem({
  onSelect,
  ...props
}: React.ComponentProps<"button"> & { onSelect?: () => void }) {
  return <button type="button" onClick={onSelect} {...props} />;
}

export function CommandSeparator(props: React.ComponentProps<"hr">) {
  return <hr {...props} />;
}

export function CommandShortcut(props: React.ComponentProps<"span">) {
  return <span {...props} />;
}
