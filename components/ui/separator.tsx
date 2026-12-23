import * as React from "react";
import { cn } from "cn";

export function Separator({
  className,
  ...props
}: React.ComponentProps<"hr">) {
  return (
    <hr
      className={cn("shrink-0 border-t border-border", className)}
      {...props}
    />
  );
}
