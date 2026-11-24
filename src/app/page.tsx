"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { StageId } from "@/lib/business-days";
import { formatCOP, formatPercentage } from "@/lib/finance-calculator";
import {
  formatStageShortLabel,
  validateStageAdvancement,
} from "@/lib/work-orders";
import { AdminPmoDailyAgenda } from "@/components/role-views";

export default function ExecutiveDashboardPage() {
  const router = useRouter();
  const {
    orders,
    currentTenant,
    hasPermission,
    stagesConfig,
    computedStageRanges,
    dashboardMetrics,
    pmoTasks,
    users,
    togglePmoTask,
    addPmoTask,
    resetSeedData,
  } = useAppStore();

  const canViewPyG = hasPermission("VIEW_PYG_NET_PROFIT");

  // Filtrar órdenes con alertas prioritarias (bloqueos documentales, retraso o facturas emitidas por cobrar)
  const priorityAlertOrders = orders.map((order) => {
    const validation = validateStageAdvancement(order, stagesConfig);
    const pendingInvoiced = order.paymentMilestones.filter(
      (m) => m.enabled && m.status === "FACTURADO"
    );
    return {
      order,
      validation,
      pendingInvoiced,
      hasRedAlert:
        order.scheduleAlert === "RETRASADO" ||
        (!validation.canAdvance && order.currentStage < 6),
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      {/* Encabezado Ejecutivo */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Dashboard Ejecutivo PMO — {currentTenant.nombreComercial}
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Indicadores aislados para la organización activa ({currentTenant.slug} · NIT {currentTenant.nit}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
          <button
            type="button"
            onClick={resetSeedData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar datos semilla
          </button>

          <Link
            href="/cronograma"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
          >
            <CalendarRange className="h-3.5 w-3.5 text-[#6E6E73]" />
            Ver Cronograma Gantt
          </Link>
        </div>
      </div>

      {/* 1. KPIs Ejecutivos Consolidados (tabular-nums) */}
      <section aria-label="KPIs Financieros Ejecutivos">
        <div
          className={`grid grid-cols-1 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] sm:grid-cols-2 sm:divide-x sm:divide-y-0 tabular-nums ${
            canViewPyG ? "lg:grid-cols-5" : "lg:grid-cols-4"
          }`}
        >
          <div className="p-5">
            <div className="text-xs font-medium text-[#6E6E73]">
              Total Contratado (Base Neta)
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight text-[#1D1D1F]">
              {formatCOP(dashboardMetrics.totalContratadoBase)}
            </div>
            <div className="mt-1 text-xs text-[#86868B]">
              Con IVA/AIU:{" "}
              {formatCOP(dashboardMetrics.totalContratadoConImpuestos)}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6E6E73]">
              Total Facturado
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight text-[#1D1D1F]">
              {formatCOP(dashboardMetrics.totalFacturado)}
            </div>
            <div className="mt-1 text-xs text-[#6E6E73]">
              {formatPercentage(
                dashboardMetrics.totalContratadoBase > 0
                  ? (dashboardMetrics.totalFacturado /
                      dashboardMetrics.totalContratadoBase) *
                      100
                  : 0
              )}{" "}
              del valor contratado
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6E6E73]">
              Total Cobrado (En Bancos)
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight text-[#16A34A]">
              {formatCOP(dashboardMetrics.totalCobrado)}
            </div>
            <div className="mt-1 text-xs text-[#6E6E73]">
              Recaudo conciliado con soporte
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6E6E73]">
              Cartera Pendiente
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight text-[#D97706]">
              {formatCOP(dashboardMetrics.carteraPendienteTotal)}
            </div>
            <div className="mt-1 text-xs text-[#6E6E73]">
              Facturado por cobrar:{" "}
              <strong className="font-semibold text-[#D97706]">
                {formatCOP(dashboardMetrics.facturadoPendienteCobro)}
              </strong>
            </div>
          </div>

          {canViewPyG && (
            <div className="p-5">
              <div className="text-xs font-medium text-[#6E6E73]">
                Utilidad Real (P&G)
              </div>
              <div className="mt-1.5 text-xl font-semibold tracking-tight text-[#1D1D1F]">
                {formatCOP(dashboardMetrics.utilidadRealTotal)}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="font-medium text-[#16A34A]">
                  Margen:{" "}
                  {formatPercentage(dashboardMetrics.margenRealPromedioPct)}
                </span>
                <span className="text-[#86868B]">
                  (Proy: {formatCOP(dashboardMetrics.utilidadProyectadaTotal)})
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Resumen Visual de O.T. por Estado (Estados 0 a 6) */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5EA] px-6 py-3.5">
          <h2 className="text-sm font-semibold text-[#1D1D1F]">
            Distribución de Órdenes por Estado del Flujo (Promesa Base:{" "}
            {computedStageRanges[6]?.startDay ?? 45} días hábiles lun–sáb)
          </h2>
          <Link
            href="/ordenes"
            className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            Ver listado completo ({orders.length} O.T.) →
          </Link>
        </div>

        <div className="grid grid-cols-2 divide-y divide-[#E5E5EA] sm:grid-cols-4 lg:grid-cols-7 lg:divide-x lg:divide-y-0">
          {([0, 1, 2, 3, 4, 5, 6] as StageId[]).map((stageId) => {
            const count = dashboardMetrics.countByStage[stageId] ?? 0;
            const rangeInfo = computedStageRanges.find(
              (r) => r.stage === stageId
            );
            return (
              <Link
                key={stageId}
                href={`/ordenes?estado=${stageId}`}
                className="flex flex-col justify-between p-4 transition-colors hover:bg-[#F5F5F7]/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#6E6E73]">
                    Estado {stageId}
                  </span>
                  <span className="text-[10px] text-[#86868B]">
                    {rangeInfo?.rangeLabel}
                  </span>
                </div>
                <div className="mt-2 text-2xl font-semibold text-[#1D1D1F]">
                  {count}
                </div>
                <div className="mt-1 truncate text-xs font-medium text-[#1D1D1F]">
                  {formatStageShortLabel(stageId).replace(/^\d+\s·\s/, "")}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Panel de Alertas Rojas Prioritarias (Bloqueos Documentales, Retrasos y Cartera Facturada) */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                Alertas Rojas Prioritarias (Bloqueos de Fase y Cartera)
              </h2>
              <p className="text-xs text-[#6E6E73]">
                Órdenes retenidas por requisitos obligatorios de archivos o
                hitos de facturación pendientes de cobro.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626] tabular-nums">
            {dashboardMetrics.redAlertsCount} bloqueos activos
          </span>
        </div>

        <div className="divide-y divide-[#E5E5EA] text-xs tabular-nums">
          {priorityAlertOrders.map(
            ({ order, validation, pendingInvoiced }) => (
              <div
                key={order.code}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#F5F5F7]/40"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#1D1D1F] px-2 py-0.5 font-semibold text-[#FFFFFF]">
                      {order.code}
                    </span>
                    <span className="text-sm font-semibold text-[#1D1D1F]">
                      {order.clientName}
                    </span>
                    <span className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 font-medium text-[#1D1D1F]">
                      {formatStageShortLabel(order.currentStage)}
                    </span>
                    <span className="text-[#6E6E73]">
                      Entrega prometida:{" "}
                      <strong className="text-[#1D1D1F]">
                        {order.deliveryDate}
                      </strong>
                    </span>
                  </div>

                  {!validation.canAdvance && order.currentStage < 6 ? (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[#DC2626]">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-medium">
                        Bloqueo hacia {validation.nextStageName}:{" "}
                        {validation.missingRequirements.join(" · ")}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 pt-0.5 text-[#16A34A]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Requisitos de etapa cumplidos</span>
                    </div>
                  )}

                  {pendingInvoiced.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[#D97706]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Cartera facturada pendiente de cobro:{" "}
                        {pendingInvoiced
                          .map(
                            (m) =>
                              `${m.label} (${formatCOP(m.amount)} · Factura ${m.invoiceNumber})`
                          )
                          .join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                <Link
                  href={`/ordenes/${order.code}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
                >
                  <span>Abrir Expediente</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
                </Link>
              </div>
            )
          )}
        </div>
      </section>

      {/* 4. Agenda Diaria de Tareas (Conectada al directorio de Usuarios y Roles) */}
      <AdminPmoDailyAgenda
        tasks={pmoTasks}
        onToggleTask={togglePmoTask}
        onSelectOrder={(code) => router.push(`/ordenes/${code}`)}
        availableUsers={users}
        orderCodes={orders.map((o) => o.code)}
        onAddTask={addPmoTask}
      />
    </div>
  );
}
