"use client";

import React from "react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  calculatePyGComparison,
  formatCOP,
  formatPercentage,
} from "@/lib/finance-calculator";
import { getEffectiveRealCosts } from "@/lib/work-orders";

export default function ReportesGerencialesPage() {
  const { orders, dashboardMetrics, computedStageRanges } = useAppStore();

  // Consolidado por rubro de costos proyectado vs real
  const costTotals = orders.reduce(
    (acc, order) => {
      const real = getEffectiveRealCosts(order);
      acc.materiasProy += order.costosProyectados.materiasPrimas;
      acc.materiasReal += real.materiasPrimas;
      acc.carpProy += order.costosProyectados.fabricacionCarpintero;
      acc.carpReal += real.fabricacionCarpintero;
      acc.instProy += order.costosProyectados.instalacionInstalador;
      acc.instReal += real.instalacionInstalador;
      acc.transProy += order.costosProyectados.transporte;
      acc.transReal += real.transporte;
      return acc;
    },
    {
      materiasProy: 0,
      materiasReal: 0,
      carpProy: 0,
      carpReal: 0,
      instProy: 0,
      instReal: 0,
      transProy: 0,
      transReal: 0,
    }
  );

  const rubrosConsolidados = [
    {
      label: "Materias Primas e Insumos",
      proy: costTotals.materiasProy,
      real: costTotals.materiasReal,
    },
    {
      label: "Fabricación / Carpintero (50% + 50%)",
      proy: costTotals.carpProy,
      real: costTotals.carpReal,
    },
    {
      label: "Instalación / Instalador (30% + 40% + 30%)",
      proy: costTotals.instProy,
      real: costTotals.instReal,
    },
    {
      label: "Transporte y Despachos Logísticos",
      proy: costTotals.transProy,
      real: costTotals.transReal,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
          Reportes Gerenciales de Rentabilidad y Tiempos
        </h1>
        <p className="mt-0.5 text-sm text-[#6E6E73]">
          Análisis consolidado de desviación presupuestal por rubro de costo y
          auditoría de tiempos del flujo operativo.
        </p>
      </div>

      {/* 1. Ejecución Presupuestal Consolidada por Rubro de Costo */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-6 py-4">
          <h2 className="text-base font-semibold text-[#1D1D1F]">
            1. Ejecución de Costos Directos Consolidada (Proyectado vs. Real)
          </h2>
          <span className="font-semibold text-[#16A34A]">
            Margen Real Consolidado:{" "}
            {formatPercentage(dashboardMetrics.margenRealPromedioPct)}
          </span>
        </div>

        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
              <th className="px-6 py-3 font-medium">Rubro de Costo</th>
              <th className="px-4 py-3 text-right font-medium">
                Presupuesto Proyectado
              </th>
              <th className="px-4 py-3 text-right font-medium">
                Costo Real Ejecutado
              </th>
              <th className="px-6 py-3 text-right font-medium">
                Variación ($)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5EA]">
            {rubrosConsolidados.map((r) => {
              const diff = r.real - r.proy;
              return (
                <tr key={r.label}>
                  <td className="px-6 py-3.5 font-medium text-[#1D1D1F]">
                    {r.label}
                  </td>
                  <td className="px-4 py-3.5 text-right text-[#6E6E73]">
                    {formatCOP(r.proy)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-[#1D1D1F]">
                    {formatCOP(r.real)}
                  </td>
                  <td
                    className={`px-6 py-3.5 text-right font-semibold ${
                      diff > 0
                        ? "text-[#DC2626]"
                        : diff < 0
                          ? "text-[#16A34A]"
                          : "text-[#6E6E73]"
                    }`}
                  >
                    {diff > 0 ? "+" : ""}
                    {formatCOP(diff)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* 2. Desempeño de Promesa de Venta por Fase */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
        <div className="border-b border-[#E5E5EA] px-6 py-4">
          <h2 className="text-base font-semibold text-[#1D1D1F]">
            2. Estructura de SLA por Estado (Días Hábiles Lunes a Sábado)
          </h2>
        </div>

        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
              <th className="px-6 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Nombre de Fase</th>
              <th className="px-4 py-3 text-right font-medium">Días Hábiles</th>
              <th className="px-4 py-3 font-medium">Ventana Acumulada</th>
              <th className="px-6 py-3 text-right font-medium">
                Órdenes en este Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5EA]">
            {computedStageRanges.map((st) => (
              <tr key={st.stage}>
                <td className="px-6 py-3.5 font-semibold text-[#1D1D1F]">
                  Estado {st.stage}
                </td>
                <td className="px-4 py-3.5 font-medium text-[#1D1D1F]">
                  {st.name}
                </td>
                <td className="px-4 py-3.5 text-right text-[#6E6E73]">
                  {st.isTerminal ? "Cierre" : `${st.businessDays} días`}
                </td>
                <td className="px-4 py-3.5 text-[#6E6E73]">{st.rangeLabel}</td>
                <td className="px-6 py-3.5 text-right font-semibold text-[#1D1D1F]">
                  {dashboardMetrics.countByStage[st.stage] ?? 0} O.T.
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
