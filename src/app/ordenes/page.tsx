"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  DeleteOrderModal,
  EditOrderModal,
} from "@/components/orders/OrderActionModals";
import { StageId } from "@/lib/business-days";
import { formatCOP } from "@/lib/finance-calculator";
import {
  WorkOrderRecord,
  formatStageShortLabel,
  validateStageAdvancement,
} from "@/lib/work-orders";

function HealthPill({
  order,
  canAdvance,
}: {
  order: WorkOrderRecord;
  canAdvance: boolean;
}) {
  if (order.currentStage === 6) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-medium text-[#16A34A]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Terminado
      </span>
    );
  }
  if (order.scheduleAlert === "RETRASADO" || !canAdvance) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-medium text-[#DC2626]">
        <Lock className="h-3.5 w-3.5" />
        Bloqueo activo
      </span>
    );
  }
  if (order.scheduleAlert === "ADVERTENCIA") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#D97706]">
        <AlertTriangle className="h-3.5 w-3.5" />
        Advertencia
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-medium text-[#16A34A]">
      <CheckCircle2 className="h-3.5 w-3.5" />
      En tiempo
    </span>
  );
}

export default function OrdenesListPage() {
  const {
    currentUser,
    orders,
    stagesConfig,
    users,
    assignCarpenterToOrder,
    assignInstallerToOrder,
    globalSearchQuery,
    setIsNewOrderModalOpen,
    nextOrderMeta,
  } = useAppStore();

  const canDeleteOrder =
    currentUser?.role === "ADMINISTRADOR" ||
    currentUser?.role === "SUPER_ADMIN";
  const [editingOrder, setEditingOrder] = useState<WorkOrderRecord | null>(
    null
  );
  const [deletingOrder, setDeletingOrder] = useState<WorkOrderRecord | null>(
    null
  );

  const activeCarpenters = useMemo(
    () => users.filter((u) => u.role === "CARPINTERO" && u.active),
    [users]
  );

  const activeInstallers = useMemo(
    () => users.filter((u) => u.role === "INSTALADOR" && u.active),
    [users]
  );

  const [stageFilter, setStageFilter] = useState<StageId | "ALL">("ALL");
  const [healthFilter, setHealthFilter] = useState<
    "ALL" | "BLOQUEADAS" | "AL_DIA"
  >("ALL");
  const [localQuery, setLocalQuery] = useState("");

  const effectiveQuery = (localQuery || globalSearchQuery).trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (stageFilter !== "ALL" && order.currentStage !== stageFilter) {
        return false;
      }

      const validation = validateStageAdvancement(order, stagesConfig);
      const isBlocked =
        order.scheduleAlert === "RETRASADO" ||
        (!validation.canAdvance && order.currentStage < 6);

      if (healthFilter === "BLOQUEADAS" && !isBlocked) return false;
      if (healthFilter === "AL_DIA" && isBlocked) return false;

      if (effectiveQuery) {
        const matches =
          order.code.toLowerCase().includes(effectiveQuery) ||
          order.clientName.toLowerCase().includes(effectiveQuery) ||
          order.clientDocument.toLowerCase().includes(effectiveQuery) ||
          order.productPackage.toLowerCase().includes(effectiveQuery);
        if (!matches) return false;
      }

      return true;
    });
  }, [orders, stagesConfig, stageFilter, healthFilter, effectiveQuery]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Órdenes de Trabajo
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Selecciona cualquier orden para abrir su expediente detallado por
            pestañas (Flujo 0-6, Finanzas y P&G, Paquete Técnico e Historial).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewOrderModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336] tabular-nums"
        >
          <Plus className="h-3.5 w-3.5" />
          Crear Orden ({nextOrderMeta.nextCode})
        </button>
      </div>

      {/* Barra minimalista de filtros por Estado, Semáforo y Buscador */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter("ALL")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              stageFilter === "ALL"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
            }`}
          >
            Todas ({orders.length})
          </button>
          {([0, 1, 2, 3, 4, 5, 6] as StageId[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                stageFilter === st
                  ? "bg-[#1D1D1F] text-[#FFFFFF]"
                  : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
              }`}
            >
              {formatStageShortLabel(st)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-0.5">
            {[
              { id: "ALL", label: "Todos" },
              { id: "BLOQUEADAS", label: "Con bloqueo" },
              { id: "AL_DIA", label: "Habilitadas" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setHealthFilter(
                    item.id as "ALL" | "BLOQUEADAS" | "AL_DIA"
                  )
                }
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  healthFilter === item.id
                    ? "bg-[#FFFFFF] text-[#1D1D1F]"
                    : "text-[#6E6E73]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1">
            <Search className="mr-1.5 h-3.5 w-3.5 text-[#86868B]" />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filtrar por código o cliente..."
              className="w-44 bg-transparent text-xs text-[#1D1D1F] placeholder-[#86868B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tabla de Órdenes de Trabajo */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7]/70 text-[#6E6E73]">
                <th className="px-5 py-3.5 font-medium">Código</th>
                <th className="px-5 py-3.5 font-medium">Cliente / Paquete</th>
                <th className="px-4 py-3.5 font-medium">Etapa Actual</th>
                <th className="px-4 py-3.5 font-medium">
                  Carpintero (F4) / Instalador (F5)
                </th>
                <th className="px-4 py-3.5 font-medium">Venta → Entrega</th>
                <th className="px-4 py-3.5 text-right font-medium">
                  Valor Base / Total
                </th>
                <th className="px-4 py-3.5 text-right font-medium">
                  Cobrado Cliente
                </th>
                <th className="px-4 py-3.5 font-medium">Semáforo</th>
                <th className="px-5 py-3.5 text-right font-medium">
                  Expediente
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {filteredOrders.map((order) => {
                const validation = validateStageAdvancement(
                  order,
                  stagesConfig
                );
                const cobrado = order.paymentMilestones
                  .filter((m) => m.enabled && m.status === "COBRADO")
                  .reduce((sum, m) => sum + m.amount, 0);

                return (
                  <tr
                    key={order.code}
                    className="transition-colors hover:bg-[#F5F5F7]/50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#1D1D1F]">
                      <Link
                        href={`/ordenes/${order.code}`}
                        className="hover:underline"
                      >
                        {order.code}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#1D1D1F]">
                        {order.clientName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#6E6E73]">
                        {order.productPackage}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 font-medium text-[#1D1D1F]">
                        {formatStageShortLabel(order.currentStage)}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-16 text-[10px] font-medium text-[#6E6E73]">
                            Carpintero:
                          </span>
                          <select
                            aria-label={`Asignar carpintero a ${order.code}`}
                            value={
                              order.assignedCarpenterId ??
                              activeCarpenters[0]?.id ??
                              ""
                            }
                            onChange={(e) =>
                              assignCarpenterToOrder(order.code, e.target.value)
                            }
                            className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-[#1D1D1F]"
                          >
                            {activeCarpenters.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-16 text-[10px] font-medium text-[#6E6E73]">
                            Instalador:
                          </span>
                          <select
                            aria-label={`Asignar instalador a ${order.code}`}
                            value={
                              order.assignedInstallerId ??
                              activeInstallers[0]?.id ??
                              ""
                            }
                            onChange={(e) =>
                              assignInstallerToOrder(order.code, e.target.value)
                            }
                            className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-[#1D1D1F]"
                          >
                            {activeInstallers.map((inst) => (
                              <option key={inst.id} value={inst.id}>
                                {inst.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[#6E6E73]">
                      <div>{order.saleDate}</div>
                      <div className="font-semibold text-[#1D1D1F]">
                        → {order.deliveryDate}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <div className="font-semibold text-[#1D1D1F]">
                        {formatCOP(order.valorBase)}
                      </div>
                      <div className="text-[11px] text-[#86868B]">
                        {formatCOP(order.valorTotalContrato)} (
                        {order.taxRegime === "IVA_GENERAL" ? "IVA 19%" : "AIU"})
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-[#16A34A]">
                      {formatCOP(cobrado)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <HealthPill
                        order={order}
                        canAdvance={validation.canAdvance}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/ordenes/${order.code}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
                        >
                          <span>Detalle</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
                        </Link>
                        <Link
                          href={`/cert/${order.certificateToken || order.code}`}
                          target="_blank"
                          title="Certificado Digital de Entrega y Garantía"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-1.5 font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
                        >
                          <FileCheck2 className="h-3.5 w-3.5 text-[#16A34A]" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditingOrder(order)}
                          title={`Editar ${order.code}`}
                          className="inline-flex items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-1.5 text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {canDeleteOrder && (
                          <button
                            type="button"
                            onClick={() => setDeletingOrder(order)}
                            title={`Eliminar ${order.code}`}
                            className="inline-flex items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editingOrder && (
        <EditOrderModal
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
        />
      )}

      {deletingOrder && (
        <DeleteOrderModal
          order={deletingOrder}
          onClose={() => setDeletingOrder(null)}
        />
      )}
    </div>
  );
}
