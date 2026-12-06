"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";

import type { Tone } from "@/design-system";
import { cn } from "@/lib/utils";

/** Design-system Tabs (design-system/components/Tabs) on Radix Tabs. */
export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("tg-tabs", className)} {...props} />;
}

export function TabsTrigger({
  tone,
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger> & { tone?: Tone }) {
  return (
    <TabsPrimitive.Trigger
      data-tone={tone}
      className={cn("tg-tab", className)}
      {...props}
    />
  );
}

export const TabsContent = TabsPrimitive.Content;
