"use client";

import type { ReactNode } from "react";

export function Hint({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
}) {
  return <span title={label}>{children}</span>;
}
