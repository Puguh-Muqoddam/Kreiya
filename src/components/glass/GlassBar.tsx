import React from "react";

export interface GlassBarProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "nav" | "header" | "section";
  rounded?: "pill" | "sheet";
}

/**
 * Liquid Glass Primitive (Navigation & Floating Control Layer Only).
 * Batas dosis (Apple HIG & R-10): maksimal 1 sampai 2 elemen per viewport,
 * dilarang menumpuk glass-on-glass atau dipakai pada kartu konten utama.
 */
export function GlassBar({
  as: Tag = "div",
  rounded = "pill",
  className = "",
  children,
  ...props
}: GlassBarProps) {
  const radiusClass =
    rounded === "pill"
      ? "rounded-3xl md:rounded-glass-bar"
      : "rounded-glass-sheet";

  return (
    <Tag
      className={["kreiya-liquid-glass", radiusClass, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </Tag>
  );
}
