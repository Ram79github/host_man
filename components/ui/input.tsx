import * as React from "react";
import { cn } from "cn";

export function Input({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus:border-ring",
        className
      )}
      {...props}
    />
  );
}
