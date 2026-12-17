import React from "react";

export type SurfaceVariant = "default" | "subtle";

export interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SurfaceVariant;
  as?: "div" | "section" | "article" | "aside";
}

const variantClasses: Record<SurfaceVariant, string> = {
  default:
    "kreiya-glass-panel hover:border-[var(--glass-rim)] hover:shadow-[var(--glass-shadow)]",
  subtle: "kreiya-glass-well",
};

export function SurfaceCard({
  variant = "default",
  as: Tag = "div",
  className = "",
  children,
  ...props
}: SurfaceCardProps) {
  const merged = ["rounded-card text-ink", variantClasses[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag className={merged} {...props}>
      {children}
    </Tag>
  );
}
