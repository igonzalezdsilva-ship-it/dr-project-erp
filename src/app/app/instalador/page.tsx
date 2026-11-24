"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  MapPin,
  MapPinCheck,
  QrCode,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { buildPublicCertificateUrl } from "@/lib/app-url";
import { MobileShell, MobileTabItem } from "@/components/layout/MobileShell";
import { formatCOP } from "@/lib/finance-calculator";

type InstallerTabId = "OBRAS" | "VISITA_PREVIA" | "AVANCES" | "CERTIFICADOS_QR";

const INSTALLER_TABS: MobileTabItem[] = [
  { id: "OBRAS", label: "Mis Obras", icon: ClipboardList },
  { id: "VISITA_PREVIA", label: "Visita Previa", icon: MapPinCheck },
  { id: "AVANCES", label: "Avances (30/40/30)", icon: SlidersHorizontal },
  { id: "CERTIFICADOS_QR", label: "Certificados QR", icon: QrCode },
];

export default function AppInstaladorMobilePage() {
  const { orders, updateOrderByCode, signDigitalCertificate } = useAppStore();

  const [activeTab, setActiveTab] = useState<InstallerTabId>("OBRAS");
  const [selectedCode, setSelectedCode] = useState<string>("OT-001");
  const [signerName, setSignerName] = useState("");
  const [signerDoc, setSignerDoc] = useState("");

  const activeOrder =
    orders.find((o) => o.code === selectedCode) ?? orders[0] ?? null;

  if (!activeOrder) {
    return (
      <MobileShell
        roleTitle="App Móvil Instalador · Obra"
        activeOrderCode="Sin O.T."
        tabs={INSTALLER_TABS}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as InstallerTabId)}
      >
        <div className="py-12 text-center text-xs text-[#6E6E73]">
          No tienes obras asignadas actualmente en tu empresa.
        </div>
      </MobileShell>
    );
  }

  const currentOrder = activeOrder;

  function handleSignSubmit(e: React.FormEvent) {
    e.preventDefault();
    signDigitalCertificate(
      currentOrder.code,
      signerName || currentOrder.clientName,
      signerDoc || currentOrder.clientDocument
    );
  }

  return (
    <MobileShell
      roleTitle="App Móvil Instalador · Obra"
      activeOrderCode={activeOrder.code}
      tabs={INSTALLER_TABS}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as InstallerTabId)}
    >
      {/* TAB 1: MIS OBRAS */}
      {activeTab === "OBRAS" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Mis Obras de Instalación
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Selecciona una obra para gestionar Visita Previa, cortes de avance
              (30% / 70% / 100%) y Certificado QR.
            </p>
          </div>

          <div className="space-y-2.5">
            {orders.map((order) => {
              const isSelected = order.code === activeOrder.code;
              const signed = order.gates.fase5CertificadoFirmadoCliente;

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
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        signed
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      }`}
                    >
                      {signed
                        ? "Certificado ✓"
                        : `${order.gates.fase5AvanceInstalacionPct}% Obra`}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-[#6E6E73]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{order.clientAddress}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: VISITA PREVIA Y PLANOS */}
      {activeTab === "VISITA_PREVIA" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Visita Previa de Rectificación ({activeOrder.code})
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Check obligatorio de rectificación de medidas en obra antes de
              iniciar el montaje final.
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4 font-semibold text-[#1D1D1F]">
            <span>Check Visita Previa Validada en Obra</span>
            <input
              type="checkbox"
              checked={activeOrder.gates.fase5VisitaPreviaRectificacion}
              onChange={(e) =>
                updateOrderByCode(activeOrder.code, (o) => ({
                  ...o,
                  gates: {
                    ...o.gates,
                    fase5VisitaPreviaRectificacion: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 accent-[#1D1D1F]"
            />
          </label>

          <div className="space-y-2 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4">
            <div className="font-semibold text-[#1D1D1F]">
              Planos y Acta de Obra
            </div>
            <div className="text-[11px] text-[#6E6E73]">
              Plano Axonométrico:{" "}
              <strong className="text-[#1D1D1F]">
                {activeOrder.gates.fase1PlanoAxonometricoFile || "Pendiente"}
              </strong>
            </div>
            <div className="text-[11px] text-[#6E6E73]">
              Render Aprobado:{" "}
              <strong className="text-[#1D1D1F]">
                {activeOrder.gates.fase2RenderFile || "Pendiente"}
              </strong>
            </div>
            <div className="text-[11px] text-[#6E6E73]">
              Acta Visita 0:{" "}
              <strong className="text-[#1D1D1F]">
                {activeOrder.gates.fase1ActaObraTexto || "Sin observaciones"}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AVANCES (30 / 40 / 30) */}
      {activeTab === "AVANCES" && (
        <div className="space-y-4 tabular-nums">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                Cortes de Avance y Pagos (30% / 40% / 30%)
              </h1>
              <p className="text-[11px] text-[#6E6E73]">
                Reporta el corte de avance de instalación en obra.
              </p>
            </div>
            <span className="text-sm font-semibold text-[#1D1D1F]">
              {activeOrder.gates.fase5AvanceInstalacionPct}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { pct: 30, label: "30% · 1er Corte" },
              { pct: 70, label: "70% · 2do Corte" },
              { pct: 100, label: "100% · Entrega" },
            ].map((item) => (
              <button
                key={item.pct}
                type="button"
                onClick={() =>
                  updateOrderByCode(activeOrder.code, (o) => ({
                    ...o,
                    gates: { ...o.gates, fase5AvanceInstalacionPct: item.pct },
                  }))
                }
                className={`rounded-lg border py-2.5 font-semibold ${
                  activeOrder.gates.fase5AvanceInstalacionPct === item.pct
                    ? "border-[#1D1D1F] bg-[#1D1D1F] text-[#FFFFFF]"
                    : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {activeOrder.installerPayments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-3.5"
              >
                <div>
                  <div className="font-semibold text-[#1D1D1F]">{p.label}</div>
                  <div className="text-xs font-semibold text-[#6E6E73]">
                    {formatCOP(p.amount)}
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    p.status === "PAGADO"
                      ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                      : "border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73]"
                  }`}
                >
                  {p.status === "PAGADO" ? "Pagado ✓" : "Pendiente"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CERTIFICADOS QR */}
      {activeTab === "CERTIFICADOS_QR" && (
        <div className="space-y-4 tabular-nums">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Certificado Digital de Entrega y Garantía ({activeOrder.code})
            </h1>
            <p className="text-[11px] text-[#6E6E73]">
              Entrega el dispositivo al cliente o pídele escanear el código QR
              para firmar digitalmente a satisfacción.
            </p>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-5 text-center">
            <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-2.5">
              <QrCode className="h-20 w-20 text-[#1D1D1F]" />
            </div>
            <div className="mt-2.5 font-semibold text-[#1D1D1F]">
              URL de Firma Digital en Línea
            </div>
            <div className="mt-0.5 break-all text-[11px] text-[#6E6E73]">
              {buildPublicCertificateUrl(
                activeOrder.certificateToken ||
                  activeOrder.gates.fase5CertificadoUrl
              )}
            </div>
          </div>

          {activeOrder.gates.fase5CertificadoFirmadoCliente ? (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-[#16A34A]">
              <div className="flex items-center gap-1.5 font-semibold">
                <UserCheck className="h-4 w-4" />
                Certificado Firmado Digitalmente
              </div>
              <div className="mt-1 text-[11px]">
                Recibido por:{" "}
                <strong>
                  {activeOrder.gates.fase5CertificadoFirmadoPor}
                </strong>{" "}
                (ID: {activeOrder.gates.fase5CertificadoFirmadoCedula})
              </div>
              <div className="text-[11px]">
                Fecha: {activeOrder.gates.fase5CertificadoFirmadoFecha}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSignSubmit} className="space-y-2.5">
              <input
                type="text"
                placeholder={`Nombre firmante (${activeOrder.clientName})`}
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder={`Cédula / NIT (${activeOrder.clientDocument})`}
                value={signerDoc}
                onChange={(e) => setSignerDoc(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#1D1D1F] py-3 font-semibold text-[#FFFFFF] hover:bg-[#333336]"
              >
                Estampar Firma Digital del Cliente y Activar Garantía
              </button>
            </form>
          )}
        </div>
      )}
    </MobileShell>
  );
}
