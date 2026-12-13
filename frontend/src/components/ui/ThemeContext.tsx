"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  resolvedTheme: "dark",
  setThemePreference: () => {},
  toggleTheme: () => {},
});

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "dark";
}

function applyThemeToDom(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
  }
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemePreference>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("ff-theme") as ThemePreference | null;
    const initial: ThemePreference =
      saved === "light" || saved === "dark" || saved === "system" ? saved : "dark";
    setTheme(initial);
    setResolvedTheme(applyThemeToDom(initial));

    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      const current = window.localStorage.getItem("ff-theme") as ThemePreference | null;
      if (current === "system") {
        setResolvedTheme(applyThemeToDom("system"));
      }
    };
    media?.addEventListener?.("change", onMediaChange);
    return () => media?.removeEventListener?.("change", onMediaChange);
  }, []);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setTheme(pref);
    window.localStorage.setItem("ff-theme", pref);
    setResolvedTheme(applyThemeToDom(pref));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const currentResolved = resolveTheme(prev);
      const next: ThemePreference = currentResolved === "light" ? "dark" : "light";
      window.localStorage.setItem("ff-theme", next);
      setResolvedTheme(applyThemeToDom(next));
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setThemePreference, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
