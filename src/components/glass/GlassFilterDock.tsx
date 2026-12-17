"use client";

import React from "react";
import { GlassBar } from "@/components/glass/GlassBar";

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
}

export interface GlassFilterDockProps<T extends string = string> {
  ariaLabel: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (next: T) => void;
}

export function GlassFilterDock<T extends string = string>({
  ariaLabel,
  options,
  value,
  onChange,
}: GlassFilterDockProps<T>) {
  return (
    <GlassBar
      as="div"
      role="toolbar"
      aria-label={ariaLabel}
      rounded="sheet"
      className="overflow-x-auto p-2 sm:rounded-glass-bar"
    >
      <div className="flex min-w-max items-center gap-1.5">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={[
                "inline-flex min-h-11 items-center gap-1.5 rounded-glass-bar px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-150 sm:text-sm",
                active
                  ? "kreiya-glossy-soga font-bold text-soga-ink"
                  : "bg-transparent text-ink hover:bg-subtle/75",
              ].join(" ")}
            >
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </GlassBar>
  );
}
