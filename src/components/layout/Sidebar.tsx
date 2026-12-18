"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarRange,
  ClipboardList,
  GraduationCap,
  HardHat,
  LayoutDashboard,
  LogOut,
  MapPinCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { PermissionKey, useAppStore } from "@/context/AppStoreContext";
import { DrProjectIcon } from "@/components/brand/DrProjectIcon";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeVariant?: "danger" | "neutral";
  requiredPermission?: PermissionKey;
}

interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    orders,
    dashboardMetrics,
    currentUser,
    currentTenant,
    hasPermission,
    logout,
  } = useAppStore();

  const activeOrdersCount = orders.filter((o) => o.currentStage < 6).length;
  const redAlertsCount = dashboardMetrics.redAlertsCount;

  const navGroups: NavGroup[] = [
    {
      groupTitle: "PRINCIPAL",
      items: [
        {
          label: "Dashboard",
          href: "/",
          icon: LayoutDashboard,
          badge: redAlertsCount > 0 ? redAlertsCount : undefined,
          badgeVariant: "danger",
        },
      ],
    },
    {
      groupTitle: "OPERACIÓN",
      items: [
        {
          label: "Órdenes de Trabajo",
          href: "/ordenes",
          icon: ClipboardList,
          badge: activeOrdersCount,
          badgeVariant: "neutral",
        },
        {
          label: "Cronograma Gantt",
          href: "/cronograma",
          icon: CalendarRange,
        },
        {
          label: "Visitas y Actas",
          href: "/visitas",
          icon: MapPinCheck,
        },
        {
          label: "Compras y Logística",
          href: "/compras",
          icon: Truck,
        },
      ],
    },
    {
      groupTitle: "ADMINISTRACIÓN",
      items: [
        {
          label: "Finanzas y Cartera",
          href: "/finanzas",
          icon: Wallet,
        },
        {
          label: "Clientes",
          href: "/clientes",
          icon: Users,
        },
        {
          label: "Reportes",
          href: "/reportes",
          icon: BarChart3,
          requiredPermission: "VIEW_EXECUTIVE_REPORTS",
        },
      ],
    },
    {
      groupTitle: "ECOSISTEMA",
      items: [
        {
          label: "Equipo y Técnicos",
          href: "/equipo",
          icon: HardHat,
        },
        {
          label: "E-Learning",
          href: "/elearning",
          icon: GraduationCap,
        },
        {
          label: "Manual",
          href: "/manual",
          icon: BookOpen,
        },
      ],
    },
  ];

  function isRouteActive(href: string): boolean {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleLogout() {
    logout();
    onCloseMobile();
    router.push("/login");
  }

  const canSeeConfig = hasPermission("MANAGE_CONFIG_USERS");

  const sidebarContent = (
    <aside
      aria-label="Navegación Principal Admin / PMO"
      className={`flex h-full flex-col justify-between border-r border-[#E5E5EA] bg-[#F5F5F7] transition-all duration-200 select-none ${
        collapsed ? "w-[72px]" : "w-[256px]"
      }`}
    >
      {/* Cabecera del Sidebar con Identidad del Tenant */}
      <div>
        <div
          className={`flex h-[60px] items-center border-b border-[#E5E5EA] px-4 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed ? (
            <Link
              href="/"
              onClick={onCloseMobile}
              className="flex min-w-0 items-center gap-2.5"
            >
              <DrProjectIcon className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-tight text-[#1D1D1F]">
                  Dr. Project
                </div>
                <div className="truncate text-[10px] font-medium text-[#6E6E73]">
                  {currentTenant.nombreComercial}
                </div>
              </div>
            </Link>
          ) : (
            <Link
              href="/"
              onClick={onCloseMobile}
              title="Dr. Project"
              className="flex items-center justify-center"
            >
              <DrProjectIcon className="h-7 w-7 shrink-0" />
            </Link>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            title={
              collapsed ? "Expandir menú lateral" : "Colapsar menú lateral"
            }
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6E6E73] transition-colors hover:bg-[#FFFFFF] hover:text-[#1D1D1F]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Secciones del Menú filtradas por RBAC */}
        <nav className="space-y-5 px-3 py-4">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(
              (it) =>
                !it.requiredPermission || hasPermission(it.requiredPermission)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.groupTitle} className="space-y-1">
                {!collapsed && (
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                    {group.groupTitle}
                  </div>
                )}

                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex items-center rounded-lg px-2.5 py-2 text-xs transition-all ${
                        collapsed ? "justify-center" : "justify-between"
                      } ${
                        active
                          ? "border border-[#E5E5EA] bg-[#FFFFFF] font-medium text-[#1D1D1F]"
                          : "border border-transparent text-[#6E6E73] hover:bg-[#FFFFFF]/60 hover:text-[#1D1D1F]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? "text-[#1D1D1F]"
                              : "text-[#6E6E73] group-hover:text-[#1D1D1F]"
                          }`}
                        />
                        {!collapsed && <span>{item.label}</span>}
                      </div>

                      {item.badge !== undefined && !collapsed && (
                        <span
                          className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                            item.badgeVariant === "danger"
                              ? "border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                              : "border border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}

                      {item.badge !== undefined && collapsed && (
                        <span
                          className={`absolute top-1 right-1 h-2 w-2 rounded-full ${
                            item.badgeVariant === "danger"
                              ? "bg-[#DC2626]"
                              : "bg-[#1D1D1F]"
                          }`}
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      {/* SISTEMA + PERFIL DEL USUARIO LOGUEADO Y BOTÓN CERRAR SESIÓN */}
      <div className="space-y-3 border-t border-[#E5E5EA] p-3">
        {canSeeConfig && (
          <div>
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                SISTEMA
              </div>
            )}
            <Link
              href="/configuracion"
              onClick={onCloseMobile}
              title={collapsed ? "Configuración" : undefined}
              className={`flex items-center rounded-lg px-2.5 py-2 text-xs transition-all ${
                collapsed ? "justify-center" : "gap-2.5"
              } ${
                isRouteActive("/configuracion")
                  ? "border border-[#E5E5EA] bg-[#FFFFFF] font-medium text-[#1D1D1F]"
                  : "border border-transparent text-[#6E6E73] hover:bg-[#FFFFFF]/60 hover:text-[#1D1D1F]"
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Configuración</span>}
            </Link>
          </div>
        )}

        {/* Tarjeta del Usuario Autenticado + Empresa Tenant + Cerrar Sesión */}
        {currentUser && (
          <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-2.5 text-xs">
            {!collapsed ? (
              <div className="space-y-2">
                <div>
                  <div className="truncate font-semibold text-[#1D1D1F]">
                    {currentUser.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6E6E73]">
                    <span>{currentUser.roleLabel}</span>
                    <span className="font-mono text-[10px] text-[#86868B]">
                      @{currentUser.username}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 truncate text-[10px] font-medium text-[#6E6E73]">
                    <Building2 className="h-3 w-3 shrink-0 text-[#86868B]" />
                    <span className="truncate">
                      {currentTenant.nombreComercial}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] py-1.5 text-[11px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                title={`Cerrar sesión (${currentUser.name} · ${currentTenant.nombreComercial})`}
                className="flex w-full items-center justify-center rounded-lg p-1.5 text-[#6E6E73] hover:text-[#DC2626]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1D1D1F]/25"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
