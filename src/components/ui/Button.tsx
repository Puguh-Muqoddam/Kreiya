import React from "react";
import { Slot } from "@radix-ui/react-slot";

export type ButtonVariant =
  | "primary"
  | "tarum"
  | "secondary"
  | "heroGhost"
  | "ghost";
export type ButtonSize = "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "kreiya-glossy-soga text-soga-ink active:translate-y-px",
  tarum:
    "bg-tarum text-tarum-ink border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-tarum-hover active:translate-y-px",
  secondary:
    "kreiya-glass-control text-ink hover:bg-subtle/80 active:translate-y-px",
  heroGhost:
    "border border-[#FAF6F0]/40 bg-[#FAF6F0]/14 text-[#FAF6F0] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-[#FAF6F0]/22 active:translate-y-px",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-subtle/70 active:translate-y-px",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-12 px-6 py-3 text-sm sm:text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  asChild = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const merged = [
    "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-all duration-150 select-none",
    "disabled:opacity-55 disabled:pointer-events-none",
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (asChild) {
    return <Comp className={merged} {...props} />;
  }

  return <Comp type={type} className={merged} {...props} />;
}
