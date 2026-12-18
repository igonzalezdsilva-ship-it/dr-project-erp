"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Building2, LogOut } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { DrProjectIcon } from "@/components/brand/DrProjectIcon";

export interface MobileTabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function MobileShell({
  roleTitle,
  activeOrderCode,
  tabs,
  activeTab,
  onSelectTab,
  children,
}: {
  roleTitle: string;
  activeOrderCode: string;
  tabs: MobileTabItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { currentUser, currentTenant, logout } = useAppStore();

  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#F5F5F7] px-4 py-6">
      <div className="mx-auto flex max-w-md flex-col overflow-hidden rounded-3xl border border-[#E5E5EA] bg-[#FFFFFF]">
        {/* Cabecera del dispositivo móvil operativo con Perfil y Empresa (Tenant) */}
        <div className="space-y-2 border-b border-[#E5E5EA] bg-[#1D1D1F] px-5 py-3.5 text-[#FFFFFF] tabular-nums">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <DrProjectIcon className="h-6 w-6 shrink-0" />
              <span className="text-xs font-semibold tracking-tight">
                {roleTitle}
              </span>
            </div>
            <span className="rounded-md bg-[#333336] px-2.5 py-0.5 text-xs font-semibold">
              {activeOrderCode}
            </span>
          </div>

          {currentUser && (
            <div className="flex items-center justify-between border-t border-[#333336] pt-2 text-[11px] text-[#E5E5EA]">
              <div className="truncate pr-2">
                <span className="font-semibold text-[#FFFFFF]">
                  {currentUser.name}
                </span>{" "}
                <span className="text-[#86868B]">
                  ({currentUser.roleLabel})
                </span>
                <div className="flex items-center gap-1 truncate text-[10px] text-[#86868B]">
                  <Building2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    {currentTenant.nombreComercial}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#333336] px-2.5 py-1 text-[10px] font-medium text-[#FFFFFF] hover:bg-[#DC2626]"
              >
                <LogOut className="h-3 w-3" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
        </div>

        {/* Contenido desplazable de la pestaña activa */}
        <div className="min-h-[500px] flex-1 p-5 text-xs">{children}</div>

        {/* Barra de Navegación Inferior (Bottom Tab Bar) fija en blanco con bordes #E5E5EA */}
        <nav
          aria-label="Navegación Inferior Móvil"
          className="grid grid-cols-4 border-t border-[#E5E5EA] bg-[#FFFFFF]"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 py-3 text-[11px] transition-colors ${
                  isActive
                    ? "font-semibold text-[#1D1D1F]"
                    : "font-medium text-[#86868B] hover:text-[#1D1D1F]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-[#1D1D1F]" : "text-[#86868B]"
                  }`}
                />
                <span className="truncate px-1">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
