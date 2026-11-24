"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { formatCOP } from "@/lib/finance-calculator";
import { formatStageShortLabel } from "@/lib/work-orders";

export default function ClientesDirectoryPage() {
  const { orders } = useAppStore();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
          Directorio de Clientes y Contratos
        </h1>
        <p className="mt-0.5 text-sm text-[#6E6E73]">
          Base consolidada de clientes activos, datos de contacto para
          notificaciones automáticas y estado de cuenta por contrato.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                <th className="px-5 py-3.5 font-medium">Cliente / Cédula-NIT</th>
                <th className="px-4 py-3.5 font-medium">Contacto y Dirección</th>
                <th className="px-4 py-3.5 font-medium">Orden Activa</th>
                <th className="px-4 py-3.5 text-right font-medium">
                  Valor Base / Total
                </th>
                <th className="px-4 py-3.5 text-right font-medium">
                  Cobrado / Saldo
                </th>
                <th className="px-5 py-3.5 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {orders.map((order) => {
                const cobrado = order.paymentMilestones
                  .filter((m) => m.enabled && m.status === "COBRADO")
                  .reduce((sum, m) => sum + m.amount, 0);
                const saldo = Math.max(0, order.valorBase - cobrado);

                return (
                  <tr
                    key={order.code}
                    className="transition-colors hover:bg-[#F5F5F7]/50"
                  >
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#1D1D1F]">
                        {order.clientName}
                      </div>
                      <div className="text-[11px] text-[#6E6E73]">
                        ID: {order.clientDocument}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[11px] text-[#6E6E73]">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span>{order.clientEmail}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span>{order.clientPhone}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{order.clientAddress}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-semibold text-[#1D1D1F]">
                        {order.code}
                      </span>
                      <div className="mt-0.5 text-[11px] text-[#6E6E73]">
                        {formatStageShortLabel(order.currentStage)}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="font-semibold text-[#1D1D1F]">
                        {formatCOP(order.valorBase)}
                      </div>
                      <div className="text-[11px] text-[#86868B]">
                        Con imp: {formatCOP(order.valorTotalContrato)}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="font-semibold text-[#16A34A]">
                        {formatCOP(cobrado)}
                      </div>
                      <div className="text-[11px] text-[#D97706]">
                        Saldo: {formatCOP(saldo)}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/ordenes/${order.code}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      >
                        <span>Ver O.T.</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
