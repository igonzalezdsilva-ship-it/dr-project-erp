"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Lock,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { MobileShell, MobileTabItem } from "@/components/layout/MobileShell";
import { formatCOP } from "@/lib/finance-calculator";
import { formatStageShortLabel } from "@/lib/work-orders";

type CarpenterTabId = "PROYECTOS" | "PLANOS" | "PAGOS" | "ELEARNING";

const CARPENTER_TABS: MobileTabItem[] = [
  { id: "PROYECTOS", label: "Mis Proyectos", icon: ClipboardList },
  { id: "PLANOS", label: "Planos y Despiece", icon: FileText },
  { id: "PAGOS", label: "Mis Pagos (50/50)", icon: Wallet },
  { id: "ELEARNING", label: "E-Learning", icon: GraduationCap },
];

export default function AppCarpinteroMobilePage() {
  const {
    orders,
    updateOrderByCode,
    elearningModules,
    toggleElearningLesson,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<CarpenterTabId>("PROYECTOS");
  const [selectedCode, setSelectedCode] = useState<string>("OT-001");

  const activeOrder =
    orders.find((o) => o.code === selectedCode) ?? orders[0] ?? null;

  if (!activeOrder) {
    return (
      <MobileShell
        roleTitle="App Móvil Carpintero · Planta"
        activeOrderCode="Sin O.T."
        tabs={CARPENTER_TABS}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as CarpenterTabId)}
      >
        <div className="py-12 text-center text-xs text-[#6E6E73]">
          No tienes órdenes de trabajo asignadas actualmente en tu empresa.
        </div>
      </MobileShell>
    );
  }

  const totalCarpintero = activeOrder.carpenterPayments.reduce(
    (acc, p) => acc + p.amount,
    0
  );
  const totalPagado = activeOrder.carpenterPayments
    .filter((p) => p.status === "PAGADO")
    .reduce((acc, p) => acc + p.amount, 0);

  return (
    <MobileShell
      roleTitle="App Móvil Carpintero · Planta"
      activeOrderCode={activeOrder.code}
      tabs={CARPENTER_TABS}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as CarpenterTabId)}
    >
      {/* TAB 1: MIS PROYECTOS */}
      {activeTab === "PROYECTOS" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Mis Proyectos en Taller
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Selecciona una orden y reporta el porcentaje de avance de
              fabricación.
            </p>
          </div>

          <div className="space-y-2.5">
            {orders.map((order) => {
              const isSelected = order.code === activeOrder.code;
              const pct = order.gates.fase4AvanceFabricacionPct;

              return (
                <div
                  key={order.code}
                  onClick={() => setSelectedCode(order.code)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[#1D1D1F] bg-[#F5F5F7]"
                      : "border-[#E5E5EA] bg-[#FFFFFF]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#1D1D1F] px-2 py-0.5 font-semibold text-[#FFFFFF]">
                        {order.code}
                      </span>
                      <span className="font-semibold text-[#1D1D1F]">
                        {order.clientName}
                      </span>
                    </div>
                    <span className="rounded-full border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-0.5 font-semibold text-[#1D1D1F]">
                      {pct}% Planta
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6E6E73]">
                    {order.productPackage}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#86868B]">
                    <span>{formatStageShortLabel(order.currentStage)}</span>
                    <span>Entrega: {order.deliveryDate}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Control táctil rápido de avance de fabricación */}
          <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
            <div className="flex items-center justify-between font-semibold text-[#1D1D1F]">
              <span>Avance Planta ({activeOrder.code})</span>
              <span>{activeOrder.gates.fase4AvanceFabricacionPct}%</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[0, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() =>
                    updateOrderByCode(activeOrder.code, (o) => ({
                      ...o,
                      gates: { ...o.gates, fase4AvanceFabricacionPct: pct },
                    }))
                  }
                  className={`rounded-lg border py-2.5 font-semibold ${
                    activeOrder.gates.fase4AvanceFabricacionPct === pct
                      ? "border-[#1D1D1F] bg-[#1D1D1F] text-[#FFFFFF]"
                      : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLANOS Y DESPIECE */}
      {activeTab === "PLANOS" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Paquete Técnico ({activeOrder.code} · {activeOrder.clientName})
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Renders, planos de corte, despiece y plano axonométrico liberados
              para fabricación.
            </p>
          </div>

          <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60">
            {[
              {
                label: "Render 3D Aprobado",
                file: activeOrder.gates.fase2RenderFile,
              },
              {
                label: "Planos de Corte y Modulación",
                file: activeOrder.gates.fase2PlanosCorteFile,
              },
              {
                label: "Despiece y Listado de Insumos",
                file: activeOrder.gates.fase2ListadoInsumosFile,
              },
              {
                label: "Plano Axonométrico (Visita 0)",
                file: activeOrder.gates.fase1PlanoAxonometricoFile,
              },
            ].map((doc, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-4 py-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[#1D1D1F]" />
                  <div>
                    <div className="font-semibold text-[#1D1D1F]">
                      {doc.label}
                    </div>
                    <div className="text-[11px] text-[#6E6E73]">
                      {doc.file || "Pendiente en Fase 2"}
                    </div>
                  </div>
                </div>
                {doc.file ? (
                  <span className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-[11px] font-semibold text-[#16A34A]">
                    Disponible
                  </span>
                ) : (
                  <span className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#DC2626]">
                    Pendiente
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MIS PAGOS (50 / 50) */}
      {activeTab === "PAGOS" && (
        <div className="space-y-4 tabular-nums">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                Mis Pagos 50% / 50% ({activeOrder.code})
              </h1>
              <p className="text-[11px] text-[#6E6E73]">
                50% al alcanzar 50% de avance + 50% contra entrega en taller.
              </p>
            </div>
            <span className="font-semibold text-[#16A34A]">
              {formatCOP(totalPagado)} / {formatCOP(totalCarpintero)}
            </span>
          </div>

          <div className="space-y-3">
            {activeOrder.carpenterPayments.map((p) => {
              const unlocked =
                activeOrder.gates.fase4AvanceFabricacionPct >=
                p.requiredProgressPct;
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1D1D1F]">
                      {p.label}
                    </span>
                    <span className="text-sm font-semibold text-[#1D1D1F]">
                      {formatCOP(p.amount)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-[#6E6E73]">
                      {p.status === "PAGADO"
                        ? `${p.supportReference} (${p.paidAt})`
                        : `Exige ${p.requiredProgressPct}% de avance en taller`}
                    </span>
                    {p.status === "PAGADO" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Pagado
                      </span>
                    ) : unlocked ? (
                      <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#D97706]">
                        Habilitado cobro
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                        <Lock className="h-3 w-3" />
                        Retenido
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: E-LEARNING CARPINTERÍA */}
      {activeTab === "ELEARNING" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Capacitación de Planta (Estándares de Despiece)
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Módulos de certificación técnica para taller de carpintería.
            </p>
          </div>

          {elearningModules.map((mod) => (
            <div
              key={mod.id}
              className="space-y-2 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-3.5"
            >
              <div className="flex items-center justify-between font-semibold text-[#1D1D1F]">
                <span>
                  {mod.code} · {mod.title}
                </span>
                <span className="text-[11px] text-[#6E6E73]">
                  {mod.durationMinutes} min
                </span>
              </div>
              <div className="space-y-1.5">
                {mod.lessons.map((l) => (
                  <label
                    key={l.id}
                    className="flex items-center gap-2 rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
                  >
                    <input
                      type="checkbox"
                      checked={l.completed}
                      onChange={() => toggleElearningLesson(mod.id, l.id)}
                    />
                    <span className="text-[11px] text-[#1D1D1F]">
                      {l.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </MobileShell>
  );
}
