"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock, MapPin } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { VisitaZeroDocumentGrid } from "@/components/visitas/VisitaZeroDocumentGrid";

export default function VisitasYActasPage() {
  const { orders, currentTenant, updateOrderByCode } = useAppStore();
  const [filterMode, setFilterMode] = useState<
    "ALL" | "PENDIENTES_VISITA0" | "PENDIENTES_PREVIA"
  >("ALL");

  const filteredOrders = orders.filter((order) => {
    const hasPhotos =
      (order.gates.fase1FotosVisitaFiles?.length ?? 0) > 0 ||
      Boolean(order.gates.fase1FotosVisitaFile.trim());
    const hasVideo =
      Boolean(order.gates.fase1VideoVisitaMedia) ||
      Boolean(order.gates.fase1VideoVisitaFile.trim());
    const hasPdf =
      Boolean(order.gates.fase1PlanoAxonometricoMedia) ||
      Boolean(order.gates.fase1PlanoAxonometricoFile.trim());
    const hasActa =
      Boolean(order.gates.fase1ActaObraMedia) ||
      Boolean(order.gates.fase1ActaObraTexto.trim());

    const visita0Completa = hasPhotos && hasVideo && hasPdf && hasActa;

    if (filterMode === "PENDIENTES_VISITA0" && visita0Completa) return false;
    if (
      filterMode === "PENDIENTES_PREVIA" &&
      order.gates.fase5VisitaPreviaRectificacion
    )
      return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Visitas Técnicas y Actas de Obra
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Carga documental real para Visita 0 (máx. 3 fotografías, video de
            recorrido, plano axonométrico en PDF y acta de obra) y Visita Previa
            de {currentTenant.nombreComercial}.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-1 text-xs tabular-nums">
          {[
            { id: "ALL", label: `Todas (${orders.length})` },
            { id: "PENDIENTES_VISITA0", label: "Visita 0 Incompleta" },
            { id: "PENDIENTES_PREVIA", label: "Visita Previa Pendiente" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setFilterMode(
                  tab.id as
                    | "ALL"
                    | "PENDIENTES_VISITA0"
                    | "PENDIENTES_PREVIA"
                )
              }
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                filterMode === tab.id
                  ? "bg-[#1D1D1F] text-[#FFFFFF]"
                  : "text-[#6E6E73] hover:text-[#1D1D1F]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5 text-xs tabular-nums">
        {filteredOrders.map((order) => {
          const hasPhotos =
            (order.gates.fase1FotosVisitaFiles?.length ?? 0) > 0 ||
            Boolean(order.gates.fase1FotosVisitaFile.trim());
          const hasVideo =
            Boolean(order.gates.fase1VideoVisitaMedia) ||
            Boolean(order.gates.fase1VideoVisitaFile.trim());
          const hasPdf =
            Boolean(order.gates.fase1PlanoAxonometricoMedia) ||
            Boolean(order.gates.fase1PlanoAxonometricoFile.trim());
          const hasActa =
            Boolean(order.gates.fase1ActaObraMedia) ||
            Boolean(order.gates.fase1ActaObraTexto.trim());

          const visita0Ok = hasPhotos && hasVideo && hasPdf && hasActa;

          return (
            <section
              key={order.code}
              className="space-y-4 overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-6"
            >
              {/* Encabezado de la Orden */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md bg-[#1D1D1F] px-2.5 py-0.5 font-semibold text-[#FFFFFF]">
                      {order.code}
                    </span>
                    <span className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                      {order.clientName}
                    </span>
                    {visita0Ok ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 font-medium text-[#16A34A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Visita 0 Completa (4/4)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-medium text-[#DC2626]">
                        <Lock className="h-3.5 w-3.5" />
                        Visita 0 Bloqueada (
                        {[hasPhotos, hasVideo, hasPdf, hasActa].filter(Boolean)
                          .length}
                        /4)
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[#6E6E73]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{order.clientAddress}</span>
                    <span>·</span>
                    <span>{order.productPackage}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1.5 font-medium text-[#1D1D1F]">
                    <input
                      type="checkbox"
                      checked={order.gates.fase5VisitaPreviaRectificacion}
                      onChange={(e) =>
                        updateOrderByCode(order.code, (o) => ({
                          ...o,
                          gates: {
                            ...o.gates,
                            fase5VisitaPreviaRectificacion: e.target.checked,
                          },
                        }))
                      }
                      className="accent-[#1D1D1F]"
                    />
                    Visita Previa Rectificación (Fase 5)
                  </label>

                  <Link
                    href={`/ordenes/${order.code}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
                  >
                    <span>Ver Expediente</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
                  </Link>
                </div>
              </div>

              {/* Grid de 4 Módulos Documentales Reales de Visita 0 */}
              <VisitaZeroDocumentGrid
                order={order}
                onUpdateGates={(updater) =>
                  updateOrderByCode(order.code, (o) => ({
                    ...o,
                    gates: updater(o.gates),
                  }))
                }
              />
            </section>
          );
        })}
      </div>
    </div>
  );
}
