"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Shield } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { NewOrderModal } from "./NewOrderModal";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useAppStore } from "@/context/AppStoreContext";
import { isPublicRoute } from "@/lib/rbac";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    currentTenant,
    supportTenantId,
    exitSupportMode,
    isNewOrderModalOpen,
  } = useAppStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isPublic = isPublicRoute(pathname);
  const isSuperAdminConsole =
    pathname === "/superadmin" || pathname.startsWith("/superadmin/");
  const isSupportModeActive =
    currentUser?.role === "SUPER_ADMIN" &&
    Boolean(supportTenantId) &&
    !isSuperAdminConsole;

  const isMobileOperativeApp =
    pathname.startsWith("/app/") ||
    currentUser?.role === "CARPINTERO" ||
    currentUser?.role === "INSTALADOR";

  if (isPublic || isSuperAdminConsole) {
    return <AuthGuard>{children}</AuthGuard>;
  }

  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col bg-[#F5F5F7] text-[#1D1D1F]">
        {isSupportModeActive && (
          <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-[#1D1D1F] px-4 py-2 text-xs text-white">
            <div className="flex items-center gap-2">
              <Shield className="h-3.5 w-3.5 text-white/80" />
              <span>
                Modo Soporte: Viendo{" "}
                <strong className="font-semibold">
                  {currentTenant.nombreComercial}
                </strong>{" "}
                <span className="text-white/60 tabular-nums">
                  ({currentTenant.slug} · NIT {currentTenant.nit})
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                exitSupportMode();
                router.push("/superadmin");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Consola SuperAdmin
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {!isMobileOperativeApp && (
            <Sidebar
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
            <main className="flex-1">{children}</main>
          </div>

          {isNewOrderModalOpen && <NewOrderModal />}
        </div>
      </div>
    </AuthGuard>
  );
}
