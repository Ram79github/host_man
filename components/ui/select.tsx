"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;
export const SelectTrigger = ({ children, ...props }: ComponentProps<typeof SelectPrimitive.Trigger>) => (
  <SelectPrimitive.Trigger {...props}>
    {children}
    <SelectPrimitive.Icon><ChevronDown className="size-4" /></SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
);
export const SelectContent = (props: ComponentProps<typeof SelectPrimitive.Content>) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content {...props} className="z-50 min-w-[12rem] rounded-md border border-zinc-800 bg-zinc-950 p-1 text-zinc-100">
      <SelectPrimitive.Viewport>{props.children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
);
export const SelectItem = ({ children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) => (
  <SelectPrimitive.Item {...props} className="relative flex cursor-pointer items-center rounded px-8 py-2 outline-none data-[highlighted]:bg-zinc-800">
    <span className="absolute left-2"><SelectPrimitive.ItemIndicator><Check className="size-4" /></SelectPrimitive.ItemIndicator></span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
);
