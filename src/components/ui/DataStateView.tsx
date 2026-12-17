import React from "react";
import { Button } from "@/components/ui/Button";

export type DataStateKind = "empty" | "loading" | "error";

export interface DataStateViewProps {
  state: DataStateKind;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function DataStateView({
  state,
  title,
  description,
  actionLabel,
  onAction,
}: DataStateViewProps) {
  const isError = state === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={[
        "flex flex-col items-start gap-3 rounded-card border-2 p-6",
        isError
          ? "border-error bg-error-bg text-ink"
          : "border-strong bg-surface text-ink",
      ].join(" ")}
    >
      <div className="flex items-center gap-2.5">
        {state === "loading" ? (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 rounded-xs border-2 border-tarum bg-subtle"
          />
        ) : null}
        {state === "error" ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-error"
          >
            <path
              d="M8 2L14.5 13.5H1.5L8 2Z"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="M8 6.2V9.4M8 11.4H8.01"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        ) : null}
        {state === "empty" ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-tarum"
          >
            <rect
              x="2.5"
              y="3"
              width="11"
              height="10"
              rx="1.5"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M5 6.5H11M5 9.5H8.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        ) : null}
        <h3 className="m-0 font-serif text-lg font-bold text-ink">{title}</h3>
      </div>

      <p className="m-0 max-w-xl text-sm text-ink-muted">{description}</p>

      {actionLabel && onAction ? (
        <div className="pt-1">
          <Button
            variant={isError ? "primary" : "secondary"}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
