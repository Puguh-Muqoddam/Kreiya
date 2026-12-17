import React from "react";

export type SealTone =
  | "verified"
  | "open"
  | "waitlist"
  | "full"
  | "escrow"
  | "error";

export interface StatusSealProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone: SealTone;
  label?: string;
}

const defaultLabels: Record<SealTone, string> = {
  verified: "Kreiya-Verified",
  open: "Slot Buka",
  waitlist: "Daftar Tunggu",
  full: "Slot Penuh",
  escrow: "Escrow Terkunci",
  error: "Perlu Tindakan",
};

const toneStyles: Record<SealTone, string> = {
  verified: "bg-verified-bg text-verified border-verified",
  open: "bg-verified-bg text-verified border-verified",
  waitlist: "bg-subtle text-ink border-strong",
  full: "bg-subtle text-ink-muted border-strong",
  escrow: "bg-surface text-tarum border-tarum",
  error: "bg-error-bg text-error border-error",
};

function SealGlyph({ tone }: { tone: SealTone }) {
  if (tone === "verified" || tone === "open") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M3 8.5L6.5 12L13 4.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </svg>
    );
  }
  if (tone === "escrow") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="3.5"
          y="7"
          width="9"
          height="6.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M5.5 7V5a2.5 2.5 0 015 0v2"
          stroke="currentColor"
          strokeWidth="1.75"
        />
      </svg>
    );
  }
  if (tone === "error") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M8 2.5L14 13.5H2L8 2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M8 6.5V9.5M8 11.5H8.01"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (tone === "waitlist") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M8 5V8.2L10.3 9.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function StatusSeal({
  tone,
  label,
  className = "",
  ...props
}: StatusSealProps) {
  const text = label ?? defaultLabels[tone];
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 text-xs font-semibold tracking-tight",
        toneStyles[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <SealGlyph tone={tone} />
      <span>{text}</span>
    </span>
  );
}
