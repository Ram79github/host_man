import type { ComponentProps } from "react";

export function Separator({ className = "", ...props }: ComponentProps<"div">) {
  return <div role="separator" className={`h-px bg-zinc-800 ${className}`} {...props} />;
}
