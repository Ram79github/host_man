"use client";

import * as React from "react";
import { cn } from "cn";

type ContextValue = { open: boolean; onOpenChange: (open: boolean) => void };
const Context = React.createContext<ContextValue | null>(null);

export function Collapsible({ open, onOpenChange, className, children }: { open: boolean; onOpenChange: (open: boolean) => void; className?: string; children: React.ReactNode }) {
  return <Context.Provider value={{ open, onOpenChange }}><div className={className}>{children}</div></Context.Provider>;
}

export function CollapsibleTrigger({ className, children, ...props }: React.ComponentProps<"button">) {
  const context = React.useContext(Context);
  return <button type="button" className={className} onClick={() => context?.onOpenChange(!context.open)} {...props}>{children}</button>;
}

export function CollapsibleContent({ className, children }: React.ComponentProps<"div">) {
  const context = React.useContext(Context);
  return context?.open ? <div className={cn(className)}>{children}</div> : null;
}
