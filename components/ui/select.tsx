"use client";

import * as React from "react";
import { cn } from "cn";

type SelectContextValue = {
  value?: string;
  onValueChange?: (value: string) => void;
};

const SelectContext = React.createContext<SelectContextValue>({});

export function Select({
  value,
  onValueChange,
  children,
}: React.PropsWithChildren<SelectContextValue>) {
  return (
    <SelectContext.Provider value={{ value, onValueChange }}>
      <div className="relative inline-flex">{children}</div>
    </SelectContext.Provider>
  );
}

export function SelectTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button type="button" className={cn(className)} {...props}>
      {children}
    </button>
  );
}

export function SelectValue({ placeholder }: { placeholder?: string }) {
  const { value } = React.useContext(SelectContext);
  return <>{value ?? placeholder}</>;
}

export function SelectContent({
  className,
  children,
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("absolute z-50 mt-1 min-w-full rounded-lg border bg-popover p-1", className)}>
      {children}
    </div>
  );
}

export function SelectItem({
  value,
  children,
  className,
}: React.PropsWithChildren<{ value: string; className?: string }>) {
  const context = React.useContext(SelectContext);

  return (
    <button
      type="button"
      className={cn("flex w-full rounded px-2 py-1.5 text-left text-sm", className)}
      onClick={() => context.onValueChange?.(value)}
    >
      {children}
    </button>
  );
}
