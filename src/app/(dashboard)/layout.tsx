import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PlatformDataProvider } from "@/context/platform-data-context";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlatformDataProvider>
      <DashboardShell>{children}</DashboardShell>
    </PlatformDataProvider>
  );
}
