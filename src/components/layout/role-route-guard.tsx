"use client";

import { useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { isPathAllowedForRole } from "@/config/navigation";
import { useAppUi } from "@/context/app-ui-context";

/**
 * Prototype/demo route guard: redirects to dashboard if the current role cannot access this path.
 * Not a substitute for server-side authorization.
 */
export function RoleRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role } = useAppUi();
  const allowed = isPathAllowedForRole(pathname, role);

  useLayoutEffect(() => {
    if (!allowed) {
      router.replace("/");
    }
  }, [allowed, router]);

  if (!allowed) {
    return (
      <div className="rounded-lg border border-[var(--b1)] bg-[var(--bg-surface)] px-4 py-8 text-center text-sm text-[var(--t2)]">
        Redirecting…
      </div>
    );
  }

  return <>{children}</>;
}
