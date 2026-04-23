"use client";

import Link from "next/link";

import { SidebarNav } from "@/components/layout/sidebar-nav";
import { cn } from "@/lib/utils";

type AppSidebarProps = {
  id?: string;
  className?: string;
  pathname: string;
  onNavigate?: () => void;
};

export function AppSidebar({ id, className, pathname, onNavigate }: AppSidebarProps) {
  return (
    <aside
      id={id}
      className={cn(
        "flex h-full min-h-0 w-[220px] max-w-[220px] shrink-0 flex-col border-r bg-[var(--bg-surface)] text-[var(--t1)]",
        "border-r-[1px] border-r-[var(--b1)]",
        className
      )}
    >
      <div className="flex min-h-[72px] items-center border-b border-b-[var(--b1)] px-[18px] py-[20px]">
        <Link href="/" className="flex min-w-0 flex-col leading-tight" onClick={onNavigate}>
          <span className="truncate text-[14px] font-medium tracking-tight text-[var(--t1)]">DW-SME AI</span>
          <span className="truncate font-mono text-[11px] text-[var(--t3)]">Medical AI command deck</span>
        </Link>
      </div>
      <SidebarNav pathname={pathname} onNavigate={onNavigate} />
      <div className="mt-auto border-t border-t-[var(--b1)] p-3 font-mono text-[10px] leading-snug text-[var(--t3)]">
        Prototype · governed RAG · mock data
      </div>
    </aside>
  );
}
