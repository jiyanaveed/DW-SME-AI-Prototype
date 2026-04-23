"use client";

import Link from "next/link";

import { getNavigationForRole } from "@/config/navigation";
import { useAppUi } from "@/context/app-ui-context";
import { cn } from "@/lib/utils";

type SidebarNavProps = {
  pathname: string;
  onNavigate?: () => void;
};

export function SidebarNav({ pathname, onNavigate }: SidebarNavProps) {
  const { role } = useAppUi();
  const navigation = getNavigationForRole(role);

  return (
    <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
      {navigation.map((section) => {
        const items = section.items;
        if (items.length === 0) return null;
        return (
          <div key={section.label} className="mb-6 last:mb-0">
            <p className="px-[18px] pb-[5px] pt-[16px] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--t3)]">
              {section.label}
            </p>
            <ul className="space-y-0">
              {items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.description}
                      onClick={onNavigate}
                      className={cn(
                        "group flex cursor-pointer items-center gap-2 border-l-2 border-l-transparent px-[18px] py-[7px] text-[13px]",
                        "transition-all duration-[150ms] ease-[ease]",
                        active
                          ? "border-l-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_6%,transparent)] text-[var(--t1)]"
                          : "text-[var(--t2)] hover:bg-[var(--b1)] hover:text-[var(--t1)]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-[15px] w-[15px] shrink-0 transition-all duration-[150ms] ease-[ease]",
                          active ? "opacity-90" : "opacity-50 group-hover:opacity-90"
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
