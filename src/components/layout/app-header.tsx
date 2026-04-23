"use client";

import { Menu, PanelLeftClose } from "lucide-react";

import { useAppUi } from "@/context/app-ui-context";
import { SIMULATED_ROLES } from "@/lib/app-ui-config";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  title: string;
  onMenuClick?: () => void;
  mobileNavOpen?: boolean;
};

export function AppHeader({ title, onMenuClick, mobileNavOpen }: AppHeaderProps) {
  const { role, setRole } = useAppUi();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[52px] shrink-0 items-center justify-between gap-3 border-b bg-[var(--bg-surface)] px-[22px] py-0",
        "border-b-[1px] border-b-[var(--b1)] text-[var(--t1)]"
      )}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0 border-[1px] border-[var(--b1)] bg-transparent text-[var(--t2)] transition-all duration-[150ms] ease-[ease] hover:border-[var(--b2)] hover:bg-[var(--b1)] hover:text-[var(--t1)] lg:hidden"
          aria-expanded={mobileNavOpen}
          aria-controls="app-sidebar"
          onClick={onMenuClick}
        >
          {mobileNavOpen ? <PanelLeftClose className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
          <span className="sr-only">{mobileNavOpen ? "Close navigation" : "Open navigation"}</span>
        </Button>
        <div className="min-w-0">
          <p className="font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--t3)] sm:hidden">
            Command deck
          </p>
          <h2 className="truncate font-mono text-[12px] font-medium uppercase tracking-[0.1em] text-[var(--t3)]">{title}</h2>
        </div>
      </div>

      <div className="flex w-auto flex-row items-center justify-end gap-3">
        <ThemeSwitcher />
        <div className="flex flex-row items-center gap-2">
          <span className="hidden font-mono text-[9px] text-[var(--t3)] md:inline">Simulated role</span>
          <div
            className="flex max-w-full gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-w-[min(100%,28rem)] md:justify-end"
            role="group"
            aria-label="Switch simulated role"
          >
            {SIMULATED_ROLES.map((r) => (
              <Button
                key={r.id}
                type="button"
                variant={role === r.id ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-auto shrink-0 whitespace-nowrap rounded-[5px] border px-[12px] py-[5px] font-mono text-[11px] transition-all duration-[150ms] ease-[ease]",
                  role === r.id
                    ? "border-[var(--accent)] bg-[var(--accent)] font-medium text-[var(--bg-page)]"
                    : "border-transparent bg-transparent text-[var(--t3)] hover:border-[var(--b2)] hover:bg-[var(--bg-raised)] hover:text-[var(--t1)]"
                )}
                aria-pressed={role === r.id}
                onClick={() => setRole(r.id)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
