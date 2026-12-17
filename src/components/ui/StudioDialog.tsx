"use client";

import React, { useCallback, useRef } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

export const StudioDialog = DialogPrimitive.Root;
export const StudioDialogTrigger = DialogPrimitive.Trigger;
export const StudioDialogClose = DialogPrimitive.Close;

export interface StudioDialogContentProps
  extends DialogPrimitive.DialogContentProps {
  title: string;
  description?: string;
  badge?: string;
  size?: "md" | "lg" | "xl";
}

const sizeClasses: Record<
  NonNullable<StudioDialogContentProps["size"]>,
  string
> = {
  md: "max-w-lg",
  lg: "max-w-xl",
  xl: "max-w-2xl",
};

/**
 * iOS 26-inspired Liquid Glass UI Modal Window.
 * Features multi-layer frosted translucency, specular gradient border rim,
 * pointer-reactive caustic light sheen, glossy top reflection arc,
 * and smooth spring-like fluid transitions.
 */
export function StudioDialogContent({
  title,
  description,
  badge,
  size = "lg",
  className = "",
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: StudioDialogContentProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (modalRef.current) {
        const rect = modalRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        modalRef.current.style.setProperty("--lg-x", `${x.toFixed(1)}%`);
        modalRef.current.style.setProperty("--lg-y", `${y.toFixed(1)}%`);
        modalRef.current.style.setProperty("--lg-active", "1");
      }
      onPointerMove?.(e);
    },
    [onPointerMove]
  );

  const handlePointerLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (modalRef.current) {
        modalRef.current.style.setProperty("--lg-active", "0");
      }
      onPointerLeave?.(e);
    },
    [onPointerLeave]
  );

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className="kreiya-modal-overlay fixed inset-0 z-40 backdrop-blur-[10px]"
        style={{ backgroundColor: "var(--glass-scrim)" }}
      />
      <DialogPrimitive.Content
        ref={modalRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={[
          "kreiya-liquid-modal kreiya-specular-track kreiya-modal-window fixed top-1/2 left-1/2 z-50 max-h-[88dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-glass-sheet text-ink",
          sizeClasses[size],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {/* Top Glossy Specular Reflection Arc (Liquid Glass Window Highlight) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 z-0 h-44 w-4/5 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--accent-soga), transparent 72%)",
          }}
        />

        {/* Scrollable Inner Layer */}
        <div className="relative z-10 max-h-[88dvh] overflow-y-auto p-5 sm:p-6">
          {/* Liquid Glass Window Header */}
          <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div className="min-w-0">
              {badge ? (
                <span className="kreiya-glass-control mb-2 inline-flex items-center gap-1.5 rounded-glass-bar px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-tarum">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-soga"
                  />
                  {badge}
                </span>
              ) : null}
              <DialogPrimitive.Title className="m-0 font-serif text-xl leading-snug font-bold tracking-tight text-ink sm:text-2xl">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 mb-0 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>

            <DialogPrimitive.Close
              aria-label="Tutup jendela modal"
              className="kreiya-glass-control inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-ink hover:scale-[1.04] hover:bg-subtle/80 active:scale-95"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </DialogPrimitive.Close>
          </div>

          <div className="mt-5">{children}</div>
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
