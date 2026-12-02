"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronRight,
  Hammer,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

const ROUTE_BREADCRUMB_MAP: Record<
  string,
  { group: string; label: string }
> = {
  "/": { group: "Principal", label: "Dashboard" },
  "/ordenes": { group: "Operación", label: "Órdenes de Trabajo" },
  "/cronograma": { group: "Operación", label: "Cronograma Gantt" },
  "/visitas": { group: "Operación", label: "Visitas y Actas" },
  "/compras": { group: "Operación", label: "Compras y Logística" },
  "/finanzas": { group: "Administración", label: "Finanzas y Cartera" },
  "/clientes": { group: "Administración", label: "Clientes" },
  "/reportes": { group: "Administración", label: "Reportes" },
  "/equipo": { group: "Ecosistema", label: "Equipo y Técnicos" },
  "/elearning": { group: "Ecosistema", label: "E-Learning" },
  "/manual": { group: "Ecosistema", label: "Manual" },
  "/configuracion": { group: "Sistema", label: "Configuración" },
  "/app/carpintero": { group: "Planta Móvil", label: "App Carpintero" },
  "/app/instalador": { group: "Obra Móvil", label: "App Instalador" },
};

export function Topbar({
  onOpenMobileSidebar,
}: {
  onOpenMobileSidebar: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    orders,
    currentUser,
    currentTenant,
    supabaseSyncStatus,
    adminDemoMode,
    setAdminDemoMode,
    nextOrderMeta,
    globalSearchQuery,
    setGlobalSearchQuery,
    setIsNewOrderModalOpen,
    logout,
  } = useAppStore();

  const [searchFocused, setSearchFocused] = useState(false);
  const [localSearch, setLocalSearch] = useState(globalSearchQuery);

  useEffect(() => {
    setLocalSearch(globalSearchQuery);
  }, [globalSearchQuery]);

  useEffect(() => {
    if (localSearch === globalSearchQuery) return;
    const timer = setTimeout(() => {
      setGlobalSearchQuery(localSearch);
    }, 150);
    return () => clearTimeout(timer);
  }, [localSearch, globalSearchQuery, setGlobalSearchQuery]);

  const breadcrumbs = useMemo(() => {
    if (pathname.startsWith("/ordenes/")) {
      const code = decodeURIComponent(pathname.replace("/ordenes/", ""));
      return [
        { label: "Operación" },
        { label: "Órdenes de Trabajo", href: "/ordenes" },
        { label: code },
      ];
    }

    const mapped = ROUTE_BREADCRUMB_MAP[pathname];
    if (mapped) {
      return [{ label: mapped.group }, { label: mapped.label }];
    }

    return [{ label: "Principal" }, { label: "Dashboard" }];
  }, [pathname]);

  const activeRoleSegment = useMemo(() => {
    if (pathname.startsWith("/app/carpintero")) return "CARPINTERO";
    if (pathname.startsWith("/app/instalador")) return "INSTALADOR";
    return "ADMIN_PMO";
  }, [pathname]);

  const matchingSearchOrders = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return [];
    return orders
      .filter(
        (o) =>
          o.code.toLowerCase().includes(q) ||
          o.clientName.toLowerCase().includes(q) ||
          o.productPackage.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [orders, localSearch]);

  const isAdminOrAssistant =
    currentUser?.role === "ADMINISTRADOR" || currentUser?.role === "ASISTENTE";
  const isAdmin = currentUser?.role === "ADMINISTRADOR";

  return (
    <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[#E5E5EA] bg-[#FFFFFF]/95 px-5">
      {/* Izquierda: Menú Hamburguesa + Breadcrumb Dinámico + Badge de Empresa (Tenant) */}
      <div className="flex items-center gap-3">
        {isAdminOrAssistant && activeRoleSegment === "ADMIN_PMO" && (
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Abrir menú de navegación"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs tabular-nums"
        >
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <React.Fragment key={index}>
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-[#86868B]" />
                )}
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={
                      isLast
                        ? "font-semibold text-[#1D1D1F]"
                        : "font-medium text-[#86868B]"
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        <span className="hidden items-center gap-1.5 rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#1D1D1F] sm:inline-flex">
          <Building2 className="h-3 w-3 text-[#6E6E73]" />
          <span>{currentTenant.nombreComercial}</span>
        </span>

        <span
          title={
            supabaseSyncStatus === "synced"
              ? "Todos los cambios se respaldan automáticamente en Supabase"
              : supabaseSyncStatus === "saving"
                ? "Guardando cambios en Supabase..."
                : supabaseSyncStatus === "needs_sql"
                  ? "Faltan permisos SQL GRANT en Supabase para guardar en la nube"
                  : "Modo local (sin conexión a Supabase)"
          }
          className={`hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium xl:inline-flex ${
            supabaseSyncStatus === "synced"
              ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
              : supabaseSyncStatus === "needs_sql"
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                : "border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              supabaseSyncStatus === "synced"
                ? "bg-[#16A34A]"
                : supabaseSyncStatus === "needs_sql"
                  ? "bg-[#DC2626]"
                  : "bg-[#86868B]"
            }`}
          />
          <span>
            {supabaseSyncStatus === "synced"
              ? "Nube OK"
              : supabaseSyncStatus === "saving"
                ? "Guardando..."
                : supabaseSyncStatus === "needs_sql"
                  ? "Sin permisos DB"
                  : "Local"}
          </span>
        </span>
      </div>

      {/* Centro/Derecha: Buscador Global + Modo Demo (solo Admin) + Nueva O.T. + Cerrar Sesión */}
      <div className="flex items-center gap-2.5">
        {/* 1. Buscador rápido global (aislado por tenantId) */}
        {isAdminOrAssistant && (
          <div className="relative hidden md:block">
            <div className="flex items-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1.5 text-xs focus-within:border-[#1D1D1F] focus-within:bg-[#FFFFFF]">
              <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-[#86868B]" />
              <input
                type="search"
                value={localSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar OT-, cliente o producto..."
                className="w-44 bg-transparent text-xs text-[#1D1D1F] placeholder-[#86868B] focus:outline-none lg:w-52 tabular-nums"
              />
            </div>

            {searchFocused && matchingSearchOrders.length > 0 && (
              <div className="absolute right-0 mt-1.5 w-80 overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] py-1 text-xs shadow-sm tabular-nums">
                {matchingSearchOrders.map((order) => (
                  <button
                    key={order.code}
                    type="button"
                    onMouseDown={() => {
                      router.push(`/ordenes/${order.code}`);
                      setSearchFocused(false);
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2 text-left transition-colors hover:bg-[#F5F5F7]"
                  >
                    <div className="truncate pr-2">
                      <span className="font-semibold text-[#1D1D1F]">
                        {order.code}
                      </span>
                      <span className="ml-1.5 font-medium text-[#1D1D1F]">
                        {order.clientName}
                      </span>
                      <div className="truncate text-[11px] text-[#6E6E73]">
                        {order.productPackage}
                      </div>
                    </div>
                    <span className="shrink-0 rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-medium text-[#1D1D1F]">
                      Estado {order.currentStage}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. Modo Demo de Vistas Móviles (Exclusivo para Administrador) */}
        {isAdmin && (
          <div className="hidden items-center gap-1.5 lg:flex">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#6E6E73]">
              <input
                type="checkbox"
                checked={adminDemoMode}
                onChange={(e) => {
                  const nextVal = e.target.checked;
                  setAdminDemoMode(nextVal);
                  if (!nextVal && pathname.startsWith("/app/")) {
                    router.push("/");
                  }
                }}
                className="accent-[#1D1D1F]"
              />
              <span>Modo Demo</span>
            </label>

            {adminDemoMode && (
              <div
                role="group"
                aria-label="Conmutador Demo de Vistas"
                className="inline-flex items-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                    activeRoleSegment === "ADMIN_PMO"
                      ? "border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      : "text-[#6E6E73]"
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>PMO</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/app/carpintero")}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                    activeRoleSegment === "CARPINTERO"
                      ? "border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      : "text-[#6E6E73]"
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>Carpintero</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/app/instalador")}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                    activeRoleSegment === "INSTALADOR"
                      ? "border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      : "text-[#6E6E73]"
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Instalador</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 3. Botón Primario Contextual: + Nueva O.T. (Solo Admin / Asistente) */}
        {isAdminOrAssistant && (
          <button
            type="button"
            onClick={() => setIsNewOrderModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336] tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva O.T. ({nextOrderMeta.nextCode})</span>
          </button>
        )}

        {/* 4. Perfil Compacto y Botón Cerrar Sesión */}
        {currentUser && (
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            title={`Cerrar sesión de ${currentUser.name} (${currentUser.roleLabel})`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1D1D1F] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  );
}
