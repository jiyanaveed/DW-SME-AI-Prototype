"use client";

import { Check, Palette } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { APP_THEMES, type ThemeId } from "@/lib/app-ui-config";
import { useAppUi } from "@/context/app-ui-context";
import { cn } from "@/lib/utils";

export function ThemeSwitcher() {
  const { theme, setTheme } = useAppUi();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  const current = APP_THEMES.find((t) => t.id === theme) ?? APP_THEMES[0];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-[20px] border px-2.5 font-mono text-[10px] text-[var(--t3)]",
          "border-[1px] border-[var(--b2)] bg-transparent",
          "transition-all duration-[150ms] ease-[ease] hover:border-[var(--b2)] hover:bg-[var(--b1)] hover:text-[var(--t1)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--b2)]"
        )}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <Palette className="size-3.5 shrink-0 text-[var(--t3)]" aria-hidden />
        <span className="hidden max-w-[9rem] truncate sm:inline">{current.label}</span>
        <span className="sm:hidden">Theme</span>
      </button>
      {open ? (
        <ul
          className="absolute right-0 z-50 mt-1 w-[min(100vw-2rem,16rem)] rounded-[var(--r-lg)] border border-[var(--b1)] bg-[var(--bg-raised)] p-1"
          role="listbox"
        >
          {APP_THEMES.map((t) => (
            <li key={t.id} role="option" aria-selected={t.id === theme}>
              <button
                type="button"
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-[var(--r-md)] border border-transparent px-2 py-2 text-left text-[10px]",
                  "transition-all duration-[150ms] ease-[ease] hover:border-[var(--b2)] hover:bg-[var(--b1)]",
                  t.id === theme && "border-[var(--b2)] bg-[var(--b1)]"
                )}
                onClick={() => {
                  setTheme(t.id as ThemeId);
                  setOpen(false);
                }}
              >
                <span className="flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--t1)]">
                  {t.label}
                  {t.id === theme ? <Check className="size-3.5 shrink-0 text-[var(--accent)]" aria-hidden /> : null}
                </span>
                <span className="font-mono text-[9px] leading-snug text-[var(--t3)]">{t.description}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
