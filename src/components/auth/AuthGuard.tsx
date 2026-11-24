"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppStore } from "@/context/AppStoreContext";
import {
  canRoleAccessRoute,
  getDefaultRouteForRole,
  isPublicRoute,
} from "@/lib/rbac";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isHydrated, currentUser, adminDemoMode, supportTenantId } =
    useAppStore();

  useEffect(() => {
    if (!isHydrated) return;

    if (isPublicRoute(pathname)) {
      return;
    }

    if (!currentUser) {
      router.replace("/login");
      return;
    }

    const allowed = canRoleAccessRoute(
      currentUser.role,
      pathname,
      adminDemoMode,
      Boolean(supportTenantId)
    );

    if (!allowed) {
      const target = getDefaultRouteForRole(currentUser.role);
      router.replace(target);
    }
  }, [
    isHydrated,
    currentUser,
    pathname,
    adminDemoMode,
    supportTenantId,
    router,
  ]);

  return <>{children}</>;
}
