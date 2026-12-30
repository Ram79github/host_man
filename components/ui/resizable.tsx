"use client";

import { Panel, Group, Separator } from "react-resizable-panels";
import type { ComponentProps } from "react";
import { GripVertical } from "lucide-react";

export const ResizablePanelGroup = Group;
export const ResizablePanel = Panel;
export const ResizableHandle = ({ withHandle, ...props }: ComponentProps<typeof Separator> & { withHandle?: boolean }) => (
  <Separator {...props} className="relative flex w-px items-center justify-center bg-zinc-800">
    {withHandle && (
      <span className="z-10 flex size-4 items-center justify-center rounded-sm border border-zinc-700 bg-zinc-900">
        <GripVertical className="size-3 text-zinc-500" />
      </span>
    )}
  </Separator>
);
