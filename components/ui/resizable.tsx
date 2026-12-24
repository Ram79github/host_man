"use client";

import { Panel, Group, Separator } from "react-resizable-panels";
import type { ComponentProps } from "react";

export const ResizablePanelGroup = Group;
export const ResizablePanel = Panel;
export const ResizableHandle = ({ withHandle: _withHandle, ...props }: ComponentProps<typeof Separator> & { withHandle?: boolean }) => (
  <Separator {...props} className="w-px bg-zinc-800" />
);
