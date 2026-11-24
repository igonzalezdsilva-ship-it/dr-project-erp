"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowUpRight, CalendarRange } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  calculateDeliveryPromise,
  parseLocalDate,
} from "@/lib/business-days";
import { formatCOP } from "@/lib/finance-calculator";
import { formatStageShortLabel } from "@/lib/work-orders";
import { ProjectGantt } from "@/components/gantt/ProjectGantt";

export default function CronogramaGanttPage() {
  const { orders, stagesConfig, computedStageRanges } = useAppStore();
  const [selectedOrderCode, setSelectedOrderCode] = useState<string>("OT-001");

  const selectedOrder = useMemo(
    () =>
      orders.find((o) => o.code === selectedOrderCode) ?? orders[0] ?? null,
    [orders, selectedOrderCode]
  );

  const selectedSchedule = useMemo(() => {
    if (!selectedOrder) return null;
    return calculateDeliveryPromise(selectedOrder.saleDate, stagesConfig);
  }, [selectedOrder, stagesConfig]);

  const totalPromiseDays = computedStageRanges[6]?.startDay || 45;

  if (!selectedOrder || !selectedSchedule) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm text-[#6E6E73]">
          No hay órdenes de trabajo registradas.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {/* Encabezado Principal */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Cronograma Gantt por Orden de Trabajo (2 Ejes)
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Matriz temporal de las 7 fases operativas (0 a 6) desde la Fecha de
            Venta hasta la Fecha Prometida de Entrega ({totalPromiseDays} días
            hábiles lun–sáb).
          </p>
        </div>

        <Link
          href={`/ordenes/${selectedOrder.code}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] tabular-nums"
        >
          <span>Abrir Expediente {selectedOrder.code}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
        </Link>
      </div>

      {/* Barra Superior: Selector de Orden de Trabajo + Leyenda Discreta */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-[#6E6E73]" />
            <label
              htmlFor="gantt-order-selector"
              className="font-semibold text-[#1D1D1F]"
            >
              Orden de Trabajo:
            </label>
          </div>

          <select
            id="gantt-order-selector"
            value={selectedOrder.code}
            onChange={(e) => setSelectedOrderCode(e.target.value)}
            className="rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-xs font-semibold text-[#1D1D1F] focus:border-[#1D1D1F] focus:bg-[#FFFFFF] focus:outline-none"
          >
            {orders.map((o) => {
              const formattedDelivery = format(
                parseLocalDate(o.deliveryDate),
                "dd/MM/yyyy",
                { locale: es }
              );
              return (
                <option key={o.code} value={o.code}>
                  {o.code} · {o.clientName} — Entrega: {formattedDelivery}
                </option>
              );
            })}
          </select>

          {/* Conmutador rápido entre órdenes */}
          <div className="hidden items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-0.5 xl:inline-flex">
            {orders.map((o) => {
              const active = o.code === selectedOrder.code;
              return (
                <button
                  key={o.code}
                  type="button"
                  onClick={() => setSelectedOrderCode(o.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#1D1D1F] text-[#FFFFFF]"
                      : "text-[#6E6E73] hover:text-[#1D1D1F]"
                  }`}
                >
                  {o.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Leyenda Discreta de Colores */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#BBF7D0] bg-[#F0FDF4] p-0.5">
              <span className="block h-full w-full rounded-full bg-[#16A34A]" />
            </span>
            <span className="font-medium text-[#15803D]">En tiempo</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#FDE68A] bg-[#FFFBEB] p-0.5">
              <span className="block h-full w-full rounded-full bg-[#D97706]" />
            </span>
            <span className="font-medium text-[#B45309]">
              Fuera de tiempo meta
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-dashed border-[#D1D1D6] bg-[#F5F5F7]" />
            <span className="text-[#6E6E73]">Pendiente / Futura</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#E5E5EA] bg-zinc-50/80" />
            <span className="text-[#86868B]">Domingo (No hábil)</span>
          </span>
        </div>
      </div>

      {/* Cinta de Metadatos del Proyecto Seleccionado */}
      <div className="grid grid-cols-2 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] sm:grid-cols-5 sm:divide-x sm:divide-y-0 tabular-nums">
        <div className="p-4">
          <div className="text-[11px] text-[#6E6E73]">Cliente / Contrato</div>
          <div className="mt-0.5 truncate text-sm font-semibold text-[#1D1D1F]">
            {selectedOrder.clientName}
          </div>
          <div className="text-[11px] text-[#86868B]">
            Base: {formatCOP(selectedOrder.valorBase)}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-[#6E6E73]">
            Fecha Creación (Venta)
          </div>
          <div className="mt-0.5 text-sm font-semibold text-[#1D1D1F]">
            {format(parseLocalDate(selectedOrder.saleDate), "dd/MM/yyyy", {
              locale: es,
            })}
          </div>
          <div className="text-[11px] text-[#86868B]">Inicio Fase 0</div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-[#6E6E73]">
            Fecha Prometida Entrega
          </div>
          <div className="mt-0.5 text-sm font-semibold text-[#1D1D1F]">
            {format(parseLocalDate(selectedOrder.deliveryDate), "dd/MM/yyyy", {
              locale: es,
            })}
          </div>
          <div className="text-[11px] text-[#86868B]">
            {selectedSchedule.promesaVentaDias} días hábiles (
            {selectedSchedule.sundaysExcludedCount} dom. excl.)
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-[#6E6E73]">Fase Actual</div>
          <div className="mt-0.5 text-sm font-semibold text-[#1D1D1F]">
            {formatStageShortLabel(selectedOrder.currentStage)}
          </div>
          <div className="text-[11px] text-[#86868B]">
            Pasa el cursor sobre las barras
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-[#6E6E73]">Estado de Cronograma</div>
          <div className="mt-0.5">
            {selectedOrder.scheduleAlert === "RETRASADO" ? (
              <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-semibold text-[#B45309]">
                Fuera de tiempo meta
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                En tiempo
              </span>
            )}
          </div>
        </div>
      </div>

      {/* MATRIZ DEL DIAGRAMA DE GANTT DE 2 EJES */}
      <ProjectGantt order={selectedOrder} stagesConfig={stagesConfig} />
    </div>
  );
}
