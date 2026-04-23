"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { getTitleForPath } from "@/config/navigation";
import { cn } from "@/lib/utils";

import { CommandDeckAmbient } from "@/components/command-deck/command-deck-ambient";

import { useAppUi } from "@/context/app-ui-context";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { RoleRouteGuard } from "./role-route-guard";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role } = useAppUi();
  const title = getTitleForPath(pathname, role);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [mobileOpen]);

  return (
    <div className="relative grid h-dvh min-h-0 w-full overflow-hidden bg-[var(--bg-page)] text-[var(--t1)] lg:grid-cols-[220px_minmax(0,1fr)]">
      <CommandDeckAmbient />
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[var(--b1)] backdrop-blur-[1px] transition-all duration-[150ms] ease-[ease] lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <AppSidebar
        id="app-sidebar"
        pathname={pathname}
        onNavigate={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-y-0 left-0 z-50 transition-all duration-[150ms] ease-[ease] lg:static lg:z-0 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:col-start-2">
        <AppHeader
          title={title}
          mobileNavOpen={mobileOpen}
          onMenuClick={() => setMobileOpen((o) => !o)}
        />
        <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--bg-page)] p-4 text-[var(--t1)] sm:p-6">
          <RoleRouteGuard>{children}</RoleRouteGuard>
        </main>
      </div>
    </div>
  );
}
