"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type KreiyaThemeMode = "light" | "dark" | "system";

interface ThemeContextValue {
  theme: KreiyaThemeMode;
  resolvedTheme: "light" | "dark";
  reducedTransparency: boolean;
  setTheme: (next: KreiyaThemeMode) => void;
  toggleTheme: () => void;
  setReducedTransparency: (next: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_STORAGE_KEY = "kreiya-theme";
const TRANSPARENCY_STORAGE_KEY = "kreiya-reduced-transparency";

function applyThemeToDom(mode: KreiyaThemeMode): "light" | "dark" {
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", mode === "system" ? "light dark" : mode);
  }

  if (mode === "light" || mode === "dark") {
    return mode;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<KreiyaThemeMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [reducedTransparency, setReducedTransparencyState] = useState(false);

  useEffect(() => {
    let initialMode: KreiyaThemeMode = "system";
    let initialReducedTransparency = false;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        initialMode = saved;
      }
      if (localStorage.getItem(TRANSPARENCY_STORAGE_KEY) === "true") {
        initialReducedTransparency = true;
        document.documentElement.setAttribute(
          "data-reduced-transparency",
          "true"
        );
      }
    } catch {
      // Abaikan jika localStorage diblokir mode privat
    }

    const initialResolved = applyThemeToDom(initialMode);
    queueMicrotask(() => {
      setThemeState(initialMode);
      setResolvedTheme(initialResolved);
      if (initialReducedTransparency) {
        setReducedTransparencyState(true);
      }
    });

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      setThemeState((current) => {
        if (current === "system") {
          setResolvedTheme(media.matches ? "dark" : "light");
        }
        return current;
      });
    };

    media.addEventListener("change", handleMediaChange);
    return () => media.removeEventListener("change", handleMediaChange);
  }, []);

  const setTheme = (next: KreiyaThemeMode) => {
    setThemeState(next);
    setResolvedTheme(applyThemeToDom(next));
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Abaikan kegagalan penyimpanan
    }
  };

  const toggleTheme = () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
  };

  const setReducedTransparency = (next: boolean) => {
    setReducedTransparencyState(next);
    if (next) {
      document.documentElement.setAttribute("data-reduced-transparency", "true");
    } else {
      document.documentElement.removeAttribute("data-reduced-transparency");
    }
    try {
      localStorage.setItem(TRANSPARENCY_STORAGE_KEY, String(next));
    } catch {
      // Abaikan kegagalan penyimpanan
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        reducedTransparency,
        setTheme,
        toggleTheme,
        setReducedTransparency,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useKreiyaTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useKreiyaTheme harus dipanggil di dalam ThemeProvider.");
  }
  return ctx;
}
