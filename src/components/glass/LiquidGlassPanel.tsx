"use client";

import React, { useCallback, useRef } from "react";

export interface LiquidGlassPanelProps
  extends React.HTMLAttributes<HTMLDivElement> {
  as?: "div" | "article" | "section" | "aside";
  variant?: "panel" | "modal" | "bar" | "well";
  interactive?: boolean;
}

const variantClassMap: Record<
  NonNullable<LiquidGlassPanelProps["variant"]>,
  string
> = {
  panel: "kreiya-glass-panel",
  modal: "kreiya-liquid-modal",
  bar: "kreiya-liquid-glass",
  well: "kreiya-glass-well",
};

/**
 * Interactive Liquid Glass container.
 * Tracks pointer coordinates into lightweight CSS variables (--lg-x, --lg-y)
 * to drive the specular light sheen across the glass surface and rim.
 * Automatically inert when reduced-motion or reduced-transparency is active.
 */
export function LiquidGlassPanel({
  as: Tag = "div",
  variant = "panel",
  interactive = true,
  className = "",
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}: LiquidGlassPanelProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (interactive && ref.current) {
        const rect = ref.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        ref.current.style.setProperty("--lg-x", `${x.toFixed(1)}%`);
        ref.current.style.setProperty("--lg-y", `${y.toFixed(1)}%`);
        ref.current.style.setProperty("--lg-active", "1");
      }
      onPointerMove?.(e);
    },
    [interactive, onPointerMove]
  );

  const handlePointerLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (interactive && ref.current) {
        ref.current.style.setProperty("--lg-active", "0");
      }
      onPointerLeave?.(e);
    },
    [interactive, onPointerLeave]
  );

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={[
        variantClassMap[variant],
        interactive ? "kreiya-specular-track" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </Tag>
  );
}
