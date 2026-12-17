import React from "react";

export interface CreatorMonogramProps {
  initials: string;
  tone?: "tarum" | "soga";
  size?: "sm" | "md";
}

export function CreatorMonogram({
  initials,
  tone = "tarum",
  size = "md",
}: CreatorMonogramProps) {
  const clean = initials.slice(0, 2).toUpperCase();
  const sizeClass =
    size === "sm" ? "h-9 w-9 text-xs" : "h-11 w-11 text-sm";
  const toneClass =
    tone === "soga"
      ? "bg-soga text-soga-ink border-strong"
      : "bg-tarum text-tarum-ink border-strong";

  return (
    <span
      aria-hidden="true"
      className={[
        "inline-flex shrink-0 items-center justify-center rounded-control border font-mono font-bold select-none",
        sizeClass,
        toneClass,
      ].join(" ")}
    >
      {clean}
    </span>
  );
}
