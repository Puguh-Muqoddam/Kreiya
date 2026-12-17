"use client";

import React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

export const StudioTabs = TabsPrimitive.Root;

export function StudioTabsList({
  className = "",
  ...props
}: TabsPrimitive.TabsListProps) {
  return (
    <TabsPrimitive.List
      className={[
        "inline-flex flex-wrap items-center gap-1.5 rounded-card border border-strong bg-subtle p-1.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function StudioTabsTrigger({
  className = "",
  ...props
}: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={[
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-transparent px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors duration-150",
        "hover:text-ink",
        "data-[state=active]:border-strong data-[state=active]:bg-surface data-[state=active]:font-bold data-[state=active]:text-ink",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function StudioTabsContent({
  className = "",
  ...props
}: TabsPrimitive.TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={["mt-4", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
