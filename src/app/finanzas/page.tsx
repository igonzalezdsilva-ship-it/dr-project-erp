"use client";

import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  calculatePyGComparison,
  formatCOP,
  formatPercentage,
} from "@/lib/finance-calculator";
import {
  ClientPaymentState,
  getEffectiveRealCosts,
} from "@/lib/work-orders";

export default function FinanzasYCarteraPage() {
  const {
    orders,
    dashboardMetrics,
    hasPermission,
    updateClientPaymentStatus,
  } = useAppStore();

  const canViewPyG = hasPermission("VIEW_PYG_NET_PROFIT");

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
          Finanzas y Cartera
        </h1>
        <p className="mt-0.5 text-sm text-[#6E6E73]">
          {canViewPyG
            ? "Administración central de recaudos (Pendiente / Facturado / Cobrado), régimen IVA/AIU y utilidad neta P&G."
            : "Vista operativa PMO (Asistente): Gestión de facturación y seguimiento de cartera de clientes."}
        </p>
      </div>

      {/* Resumen Financiero Superior */}
      <div
        className={`grid grid-cols-1 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] sm:divide-x sm:divide-y-0 tabular-nums ${
          canViewPyG ? "sm:grid-cols-4" : "sm:grid-cols-3"
        }`}
      >
        <div className="p-4">
          <div className="text-xs text-[#6E6E73]">Total Base Contratada</div>
          <div className="mt-1 text-lg font-semibold text-[#1D1D1F]">
            {formatCOP(dashboardMetrics.totalContratadoBase)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#6E6E73]">Total Cobrado en Bancos</div>
          <div className="mt-1 text-lg font-semibold text-[#16A34A]">
            {formatCOP(dashboardMetrics.totalCobrado)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#6E6E73]">Facturado por Cobrar</div>
          <div className="mt-1 text-lg font-semibold text-[#D97706]">
            {formatCOP(dashboardMetrics.facturadoPendienteCobro)}
          </div>
        </div>
        {canViewPyG && (
          <div className="p-4">
            <div className="text-xs text-[#6E6E73]">Utilidad Real P&G</div>
            <div className="mt-1 text-lg font-semibold text-[#1D1D1F]">
              {formatCOP(dashboardMetrics.utilidadRealTotal)} (
              {formatPercentage(dashboardMetrics.margenRealPromedioPct)})
            </div>
          </div>
        )}
      </div>

      {/* 1. Estado de Cartera de Clientes por Hito */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
        <div className="border-b border-[#E5E5EA] px-6 py-4">
          <h2 className="text-base font-semibold text-[#1D1D1F]">
            1. Libro de Cartera y Facturación por Hito del Cliente
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                <th className="px-5 py-3 font-medium">O.T. / Cliente</th>
                <th className="px-4 py-3 font-medium">Hito de Pago</th>
                <th className="px-4 py-3 text-right font-medium">Monto ($)</th>
                <th className="px-4 py-3 font-medium">Factura / Soporte</th>
                <th className="px-5 py-3 text-right font-medium">
                  Estado Independiente
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {orders.flatMap((order) =>
                order.paymentMilestones
                  .filter((m) => m.enabled)
                  .map((m) => (
                    <tr key={`${order.code}-${m.id}`}>
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/ordenes/${order.code}`}
                          className="font-semibold text-[#1D1D1F] hover:underline"
                        >
                          {order.code}
                        </Link>{" "}
                        · {order.clientName}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#1D1D1F]">
                          {m.label}
                        </div>
                        <div className="text-[11px] text-[#6E6E73]">
                          {m.triggerDescription}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-[#1D1D1F]">
                        {formatCOP(m.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-[#6E6E73]">
                        {m.invoiceNumber ? (
                          <span>Factura {m.invoiceNumber}</span>
                        ) : (
                          <span>Sin facturar</span>
                        )}
                        {m.paymentSupportFile && (
                          <div className="text-[#16A34A]">
                            {m.paymentSupportFile}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex rounded border border-[#E5E5EA] bg-[#F5F5F7] p-0.5">
                          {(
                            [
                              "PENDIENTE",
                              "FACTURADO",
                              "COBRADO",
                            ] as ClientPaymentState[]
                          ).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                updateClientPaymentStatus(order.code, m.id, st)
                              }
                              className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                                m.status === st
                                  ? st === "COBRADO"
                                    ? "bg-[#16A34A] text-[#FFFFFF]"
                                    : st === "FACTURADO"
                                      ? "bg-[#D97706] text-[#FFFFFF]"
                                      : "bg-[#1D1D1F] text-[#FFFFFF]"
                                  : "text-[#6E6E73]"
                              }`}
                            >
                              {st === "PENDIENTE"
                                ? "Pendiente"
                                : st === "FACTURADO"
                                  ? "Facturado"
                                  : "Cobrado"}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Consolidado P&G Proyectado vs. Real (Reservado a Administrador por RBAC) */}
      {canViewPyG ? (
        <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
          <div className="border-b border-[#E5E5EA] px-6 py-4">
            <h2 className="text-base font-semibold text-[#1D1D1F]">
              2. Matriz Comparativa P&G Proyectado vs. Real por Proyecto
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                  <th className="px-5 py-3 font-medium">O.T. / Cliente</th>
                  <th className="px-4 py-3 font-medium">Régimen</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Ingreso Neto (Base)
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Costos Proy.
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Costos Reales
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Utilidad Proy.
                  </th>
                  <th className="px-5 py-3 text-right font-medium">
                    Utilidad Real (Margen)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {orders.map((order) => {
                  const realCosts = getEffectiveRealCosts(order);
                  const pyg = calculatePyGComparison(
                    order.valorBase,
                    order.costosProyectados,
                    realCosts
                  );
                  return (
                    <tr key={order.code}>
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/ordenes/${order.code}`}
                          className="font-semibold text-[#1D1D1F] hover:underline"
                        >
                          {order.code} · {order.clientName}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 font-medium">
                          {order.taxRegime === "IVA_GENERAL"
                            ? "IVA 19%"
                            : "AIU"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold">
                        {formatCOP(order.valorBase)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#6E6E73]">
                        {formatCOP(pyg.proyectado.costosTotales)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium">
                        {formatCOP(pyg.real.costosTotales)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#6E6E73]">
                        {formatCOP(pyg.proyectado.utilidadPesos)} (
                        {formatPercentage(pyg.proyectado.margenPct)})
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#16A34A]">
                        {formatCOP(pyg.real.utilidadPesos)} (
                        {formatPercentage(pyg.real.margenPct)})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-5 py-4 text-xs text-[#6E6E73]">
          <Lock className="h-4 w-4 text-[#86868B]" />
          <span>
            Control RBAC (Rol Asistente): La utilidad neta P&G y la aprobación
            de pagos finales están reservadas al rol Administrador.
          </span>
        </div>
      )}
    </div>
  );
}
