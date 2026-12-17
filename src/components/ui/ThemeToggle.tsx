"use client";

import React from "react";
import { useKreiyaTheme } from "@/components/theme/ThemeProvider";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useKreiyaTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark
          ? "Mode aktif Malam Gelap. Klik untuk ganti ke Lontar Terang"
          : "Mode aktif Lontar Terang. Klik untuk ganti ke Malam Gelap"
      }
      className={[
        "kreiya-glass-control inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-ink transition-colors duration-150 hover:bg-subtle/80 active:translate-y-px sm:gap-2 sm:px-3.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {isDark ? (
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-tarum"
        >
          <path
            d="M13.2 9.8A5.5 5.5 0 016.2 2.8a5.5 5.5 0 107 7z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-soga"
        >
          <circle
            cx="8"
            cy="8"
            r="3.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M8 1.5V3.2M8 12.8V14.5M1.5 8H3.2M12.8 8H14.5M3.4 3.4L4.6 4.6M11.4 11.4L12.6 12.6M12.6 3.4L11.4 4.6M4.6 11.4L3.4 12.6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}
      <span>{isDark ? "Malam" : "Lontar"}</span>
    </button>
  );
}
