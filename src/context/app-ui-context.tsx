"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { type SimulatedRole, type ThemeId, themeUsesDarkClass } from "@/lib/app-ui-config";

/** useLayoutEffect SSR-safe — theme must apply before paint on the client without server warnings. */
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type AppUiContextValue = {
  role: SimulatedRole;
  setRole: (r: SimulatedRole) => void;
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
};

const AppUiContext = createContext<AppUiContextValue | null>(null);

function applyThemeToDocument(theme: ThemeId) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "obsidian") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", theme);
  }
  root.classList.toggle("dark", themeUsesDarkClass(theme));
}

export function AppUiProvider({
  children,
  defaultTheme = "obsidian",
  defaultRole = "student",
}: {
  children: ReactNode;
  defaultTheme?: ThemeId;
  defaultRole?: SimulatedRole;
}) {
  const [role, setRoleState] = useState<SimulatedRole>(defaultRole);
  const [theme, setThemeState] = useState<ThemeId>(defaultTheme);

  /** Apply before paint so `data-theme` / `.dark` match React state (avoids flash + token mismatch). */
  useIsomorphicLayoutEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setRole = useCallback((r: SimulatedRole) => {
    setRoleState(r);
  }, []);

  const setTheme = useCallback((t: ThemeId) => {
    setThemeState(t);
  }, []);

  const value = useMemo(
    () => ({
      role,
      setRole,
      theme,
      setTheme,
    }),
    [role, setRole, theme, setTheme]
  );

  return <AppUiContext.Provider value={value}>{children}</AppUiContext.Provider>;
}

export function useAppUi() {
  const ctx = useContext(AppUiContext);
  if (!ctx) {
    throw new Error("useAppUi must be used within AppUiProvider");
  }
  return ctx;
}

export function useAppUiOptional() {
  return useContext(AppUiContext);
}
