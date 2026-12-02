"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderOpen,
  History,
  Lock,
  Mail,
  Pencil,
  QrCode,
  Receipt,
  Trash2,
  Upload,
  UserCheck,
  Wallet,
  Wrench,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  DeleteOrderModal,
  EditOrderModal,
} from "@/components/orders/OrderActionModals";
import { buildPublicCertificateUrl } from "@/lib/app-url";
import { calculateDeliveryPromise } from "@/lib/business-days";
import {
  calculatePyGComparison,
  formatCOP,
  formatPercentage,
} from "@/lib/finance-calculator";
import {
  ClientPaymentState,
  formatStageShortLabel,
  getEffectiveRealCosts,
  validateStageAdvancement,
} from "@/lib/work-orders";
import { VisitaZeroDocumentGrid } from "@/components/visitas/VisitaZeroDocumentGrid";

type OrderDetailTab =
  | "FLUJO_BLOQUEOS"
  | "FINANZAS_PYG"
  | "ARCHIVOS_TECNICOS"
  | "HISTORIAL_NOTIFICACIONES";

function PaymentStateBadge({ state }: { state: ClientPaymentState }) {
  if (state === "COBRADO") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-medium text-[#16A34A]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Cobrado
      </span>
    );
  }
  if (state === "FACTURADO") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#D97706]">
        <AlertTriangle className="h-3.5 w-3.5" />
        Facturado pendiente
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-medium text-[#DC2626]">
      <Lock className="h-3.5 w-3.5" />
      Pendiente
    </span>
  );
}

export default function OrderDetailTabbedPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderCode = decodeURIComponent(params?.id ?? "OT-001");

  const {
    currentUser,
    orders,
    stagesConfig,
    suppliers,
    users,
    updateOrderByCode,
    advanceOrderStage,
    updateClientPaymentStatus,
    addSupplierInvoice,
    toggleContractorPayment,
    assignCarpenterToOrder,
    assignInstallerToOrder,
    signDigitalCertificate,
  } = useAppStore();

  const activeCarpenters = useMemo(
    () => users.filter((u) => u.role === "CARPINTERO" && u.active),
    [users]
  );

  const activeInstallers = useMemo(
    () => users.filter((u) => u.role === "INSTALADOR" && u.active),
    [users]
  );

  const [activeTab, setActiveTab] = useState<OrderDetailTab>("FLUJO_BLOQUEOS");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const canDeleteOrder =
    currentUser?.role === "ADMINISTRADOR" ||
    currentUser?.role === "SUPER_ADMIN";

  // Estado local para agregar factura de proveedor en Tab 2
  const [selectedSupplierId, setSelectedSupplierId] = useState("PROV-01");
  const [invoiceNumberInput, setInvoiceNumberInput] = useState("");
  const [invoiceDescInput, setInvoiceDescInput] = useState("");
  const [invoiceDateInput, setInvoiceDateInput] = useState("2026-11-23");
  const [invoiceAmountInput, setInvoiceAmountInput] = useState("");

  // Estado local para firma digital en línea del Certificado QR en Tab 1
  const [signerNameInput, setSignerNameInput] = useState("");
  const [signerDocInput, setSignerDocInput] = useState("");

  const order = useMemo(
    () => orders.find((o) => o.code === orderCode) ?? orders[0] ?? null,
    [orders, orderCode]
  );

  const schedule = useMemo(() => {
    if (!order) return null;
    return calculateDeliveryPromise(order.saleDate, stagesConfig);
  }, [order, stagesConfig]);

  const gateValidation = useMemo(() => {
    if (!order) return null;
    return validateStageAdvancement(order, stagesConfig);
  }, [order, stagesConfig]);

  const effectiveRealCosts = useMemo(() => {
    if (!order) return null;
    return getEffectiveRealCosts(order);
  }, [order]);

  const pyg = useMemo(() => {
    if (!order || !effectiveRealCosts) return null;
    return calculatePyGComparison(
      order.valorBase,
      order.costosProyectados,
      effectiveRealCosts
    );
  }, [order, effectiveRealCosts]);

  if (!order || !schedule || !gateValidation || !effectiveRealCosts || !pyg) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-sm text-[#6E6E73]">Orden no encontrada.</p>
      </div>
    );
  }

  function handleAddInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const numericAmount = Math.round(Number(invoiceAmountInput) || 0);
    if (numericAmount <= 0 || !invoiceNumberInput.trim()) return;

    addSupplierInvoice(order.code, {
      supplierId: selectedSupplierId,
      invoiceNumber: invoiceNumberInput,
      description: invoiceDescInput,
      date: invoiceDateInput,
      amount: numericAmount,
    });
    setInvoiceNumberInput("");
    setInvoiceDescInput("");
    setInvoiceAmountInput("");
  }

  function handleSignCert(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    signDigitalCertificate(
      order.code,
      signerNameInput || order.clientName,
      signerDocInput || order.clientDocument
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {/* Cabecera del Expediente de la O.T. */}
      <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
              <Link
                href="/ordenes"
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 text-xs font-medium text-[#1D1D1F] hover:bg-[#E5E5EA]/60"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Órdenes
              </Link>
              <span className="rounded-md bg-[#1D1D1F] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF]">
                {order.code}
              </span>
              <h1 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
                {order.clientName}
              </h1>
              <span className="rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-medium text-[#1D1D1F]">
                {formatStageShortLabel(order.currentStage)}
              </span>
            </div>
            <p className="text-xs text-[#6E6E73] tabular-nums">
              {order.productPackage} · C.C./NIT: {order.clientDocument} ·{" "}
              {order.clientAddress} · Entrega Prometida:{" "}
              <strong className="text-[#1D1D1F]">{order.deliveryDate}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <Link
              href={`/cert/${order.certificateToken || order.code}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#16A34A]" />
              Certificado PDF
            </Link>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </button>
            {canDeleteOrder && (
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </button>
            )}
            {order.currentStage < 6 ? (
              <button
                type="button"
                disabled={!gateValidation.canAdvance}
                onClick={() => advanceOrderStage(order.code)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336] disabled:cursor-not-allowed disabled:bg-[#E5E5EA] disabled:text-[#86868B]"
              >
                {gateValidation.canAdvance ? (
                  <>
                    <span>
                      Avanzar a Estado {gateValidation.nextStage}:{" "}
                      {gateValidation.nextStageName}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    <span>
                      Bloqueado hacia {gateValidation.nextStageName}
                    </span>
                  </>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-xs font-semibold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4" />
                Estado 6 · Proyecto Terminado
              </span>
            )}
          </div>
        </div>

        {/* Barra de Pestañas Internas (4 Tabs) para evitar scroll excesivo */}
        <div
          role="tablist"
          aria-label="Pestañas del Expediente de la Orden"
          className="flex flex-wrap border-b border-[#E5E5EA] bg-[#F5F5F7]/60 px-6"
        >
          {[
            {
              id: "FLUJO_BLOQUEOS",
              label: "1. Flujo y Bloqueos (Fases 0-6)",
              icon: FileCheck2,
            },
            {
              id: "FINANZAS_PYG",
              label: "2. Finanzas, Facturación y P&G",
              icon: Wallet,
            },
            {
              id: "ARCHIVOS_TECNICOS",
              label: "3. Archivos y Paquete Técnico",
              icon: FolderOpen,
            },
            {
              id: "HISTORIAL_NOTIFICACIONES",
              label: `4. Historial y Notificaciones (${order.notifications.length})`,
              icon: History,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id as OrderDetailTab)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition-colors tabular-nums ${
                  isActive
                    ? "border-[#1D1D1F] bg-[#FFFFFF] font-semibold text-[#1D1D1F]"
                    : "border-transparent text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: FLUJO Y BLOQUEOS (FASES 0 A 6) */}
        {activeTab === "FLUJO_BLOQUEOS" && (
          <div className="space-y-6 p-6 text-xs">
            {/* Stepper de Estados 0 a 6 */}
            <div className="grid grid-cols-2 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 sm:grid-cols-4 lg:grid-cols-7 lg:divide-x lg:divide-y-0 tabular-nums">
              {schedule.stages.map((st) => {
                const isCompleted =
                  order.currentStage > st.stage || order.currentStage === 6;
                const isCurrent = order.currentStage === st.stage;
                return (
                  <div
                    key={st.stage}
                    className={`p-3 ${isCurrent ? "bg-[#FFFFFF]" : ""}`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span
                        className={
                          isCompleted
                            ? "text-[#16A34A]"
                            : isCurrent
                              ? "text-[#1D1D1F]"
                              : "text-[#86868B]"
                        }
                      >
                        Estado {st.stage}
                      </span>
                      <span className="text-[10px] text-[#86868B]">
                        {st.rangeLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-medium text-[#1D1D1F]">
                      {st.name}
                    </div>
                    <div className="mt-1 text-[10px] text-[#6E6E73]">
                      {st.isTerminal
                        ? `Desde ${st.startDate}`
                        : `${st.startDate} → ${st.endDate}`}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Banner de Bloqueos Activos */}
            {!gateValidation.canAdvance && order.currentStage < 6 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-3.5 text-[#DC2626]">
                <div className="flex items-center gap-2 font-medium">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>
                    Requisitos obligatorios faltantes para avanzar a{" "}
                    <strong>
                      Estado {gateValidation.nextStage} (
                      {gateValidation.nextStageName})
                    </strong>
                    :
                  </span>
                </div>
                <ul className="flex flex-wrap gap-2 font-semibold">
                  {gateValidation.missingRequirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="rounded border border-[#FECACA] bg-[#FFFFFF] px-2.5 py-1"
                    >
                      • {req}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Matriz de Control Operativo, Contratistas y Certificado QR */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 tabular-nums">
              {/* Pagos y Avance Contratistas (Carpintero 50/50 + Instalador 30/40/30) */}
              <div className="space-y-4 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-5">
                <h2 className="text-sm font-semibold text-[#1D1D1F]">
                  Control de Avance y Pagos a Contratistas (Fases 4 y 5)
                </h2>

                {/* Carpintero */}
                <div className="space-y-2.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between font-semibold">
                    <span>Fase 4 · Fabricación / Carpintero (50% / 50%)</span>
                    <span>{order.gates.fase4AvanceFabricacionPct}%</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2">
                    <label
                      htmlFor="select-carpenter-fase4"
                      className="text-[11px] font-semibold text-[#1D1D1F]"
                    >
                      Asignar Carpintero (Activos):
                    </label>
                    <select
                      id="select-carpenter-fase4"
                      value={
                        order.assignedCarpenterId ??
                        activeCarpenters[0]?.id ??
                        ""
                      }
                      onChange={(e) =>
                        assignCarpenterToOrder(order.code, e.target.value)
                      }
                      className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1D1D1F]"
                    >
                      {activeCarpenters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · {c.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={order.gates.fase4AvanceFabricacionPct}
                    onChange={(e) =>
                      updateOrderByCode(order.code, (o) => ({
                        ...o,
                        gates: {
                          ...o.gates,
                          fase4AvanceFabricacionPct: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-[#1D1D1F]"
                  />
                  {order.carpenterPayments.map((p) => {
                    const unlocked =
                      order.gates.fase4AvanceFabricacionPct >=
                      p.requiredProgressPct;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded border border-[#E5E5EA] bg-[#F5F5F7]/60 px-3 py-2"
                      >
                        <div>
                          <div className="font-medium text-[#1D1D1F]">
                            {p.label}
                          </div>
                          <div className="text-[11px] text-[#6E6E73]">
                            {formatCOP(p.amount)} · Requiere{" "}
                            {p.requiredProgressPct}% avance
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked && p.status !== "PAGADO"}
                          onClick={() =>
                            toggleContractorPayment(
                              order.code,
                              "CARPINTERO",
                              p.id
                            )
                          }
                          className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                            p.status === "PAGADO"
                              ? "border border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                              : unlocked
                                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                                : "cursor-not-allowed bg-[#E5E5EA] text-[#86868B]"
                          }`}
                        >
                          {p.status === "PAGADO"
                            ? "Pagado ✓"
                            : unlocked
                              ? "Pagar 50%"
                              : "Bloqueado"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Instalador */}
                <div className="space-y-2.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      Fase 5 · Instalación / Instalador (30% / 40% / 30%)
                    </span>
                    <span>{order.gates.fase5AvanceInstalacionPct}%</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2">
                    <label
                      htmlFor="select-installer-fase5"
                      className="text-[11px] font-semibold text-[#1D1D1F]"
                    >
                      Asignar Instalador (Activos):
                    </label>
                    <select
                      id="select-installer-fase5"
                      value={
                        order.assignedInstallerId ??
                        activeInstallers[0]?.id ??
                        ""
                      }
                      onChange={(e) =>
                        assignInstallerToOrder(order.code, e.target.value)
                      }
                      className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1D1D1F]"
                    >
                      {activeInstallers.map((inst) => (
                        <option key={inst.id} value={inst.id}>
                          {inst.name} · {inst.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-2 rounded border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1.5 font-medium">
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
                    />
                    Check Obligatorio: Visita Previa (Rectificación de medidas)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={order.gates.fase5AvanceInstalacionPct}
                    onChange={(e) =>
                      updateOrderByCode(order.code, (o) => ({
                        ...o,
                        gates: {
                          ...o.gates,
                          fase5AvanceInstalacionPct: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-[#1D1D1F]"
                  />
                  {order.installerPayments.map((p) => {
                    const progressOk =
                      order.gates.fase5AvanceInstalacionPct >=
                      p.requiredProgressPct;
                    const certOk = p.requiresCertificateSignature
                      ? order.gates.fase5CertificadoFirmadoCliente
                      : true;
                    const unlocked = progressOk && certOk;

                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded border border-[#E5E5EA] bg-[#F5F5F7]/60 px-3 py-2"
                      >
                        <div>
                          <div className="font-medium text-[#1D1D1F]">
                            {p.label}
                          </div>
                          <div className="text-[11px] text-[#6E6E73]">
                            {formatCOP(p.amount)}
                            {p.requiresCertificateSignature
                              ? " · Exige Certificado firmado"
                              : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked && p.status !== "PAGADO"}
                          onClick={() =>
                            toggleContractorPayment(
                              order.code,
                              "INSTALADOR",
                              p.id
                            )
                          }
                          className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                            p.status === "PAGADO"
                              ? "border border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                              : unlocked
                                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                                : "cursor-not-allowed bg-[#E5E5EA] text-[#86868B]"
                          }`}
                        >
                          {p.status === "PAGADO"
                            ? "Pagado ✓"
                            : unlocked
                              ? `Pagar ${p.percentageOfRoleCost}%`
                              : "Bloqueado"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Certificado Digital de Entrega y Garantía (QR) y Postventa */}
              <div className="space-y-4 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-5">
                <h2 className="text-sm font-semibold text-[#1D1D1F]">
                  Certificado de Entrega y Garantía (QR / URL) y Postventa
                </h2>

                <div className="space-y-3 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[#1D1D1F]">
                        Certificado Digital de Entrega y Garantía
                      </div>
                      <div className="mt-0.5 break-all text-[11px] text-[#6E6E73]">
                        {buildPublicCertificateUrl(
                          order.certificateToken ||
                            order.gates.fase5CertificadoUrl
                        )}
                      </div>
                    </div>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-1.5">
                      <QrCode className="h-10 w-10 text-[#1D1D1F]" />
                    </div>
                  </div>

                  {order.gates.fase5CertificadoFirmadoCliente ? (
                    <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-[#16A34A]">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <UserCheck className="h-4 w-4" />
                        Firmado Digitalmente por{" "}
                        {order.gates.fase5CertificadoFirmadoPor}
                      </div>
                      <div className="mt-0.5 text-[11px]">
                        C.C./NIT: {order.gates.fase5CertificadoFirmadoCedula} ·{" "}
                        {order.gates.fase5CertificadoFirmadoFecha}
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSignCert}
                      className="space-y-2 border-t border-[#E5E5EA] pt-3"
                    >
                      <div className="text-[11px] font-medium text-[#6E6E73]">
                        Registrar Firma Digital del Cliente en Línea:
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder={order.clientName}
                          value={signerNameInput}
                          onChange={(e) => setSignerNameInput(e.target.value)}
                          className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder={order.clientDocument}
                          value={signerDocInput}
                          onChange={(e) => setSignerDocInput(e.target.value)}
                          className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full rounded-md bg-[#1D1D1F] py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                      >
                        Firmar Certificado de Entrega y Garantía
                      </button>
                    </form>
                  )}
                </div>

                {/* Postventa en Fase 6 */}
                <div className="space-y-3 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between font-semibold">
                    <span>Estado 6 · Terminado (Día 45+) y Postventa</span>
                    <span className="text-[11px] text-[#6E6E73]">
                      {order.currentStage === 6
                        ? "Habilitado"
                        : "Requiere Estado 6"}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={order.currentStage < 6}
                    onClick={() =>
                      updateOrderByCode(order.code, (o) => ({
                        ...o,
                        gates: {
                          ...o.gates,
                          fase6PostventaSolicitada:
                            !o.gates.fase6PostventaSolicitada,
                          fase6PostventaDetalle:
                            o.gates.fase6PostventaDetalle ||
                            "Solicitud de ajuste de herrajes y revisión de garantía.",
                        },
                      }))
                    }
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md border px-3 py-2 font-medium ${
                      order.currentStage < 6
                        ? "cursor-not-allowed border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B]"
                        : order.gates.fase6PostventaSolicitada
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : "border-[#1D1D1F] bg-[#FFFFFF] text-[#1D1D1F]"
                    }`}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    {order.gates.fase6PostventaSolicitada
                      ? "Postventa Activa"
                      : "Botón Opcional de Postventa"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FINANZAS, FACTURACIÓN Y P&G */}
        {activeTab === "FINANZAS_PYG" && (
          <div className="space-y-6 p-6 text-xs tabular-nums">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Hitos de Pago del Cliente (Pendiente / Facturado / Cobrado) */}
              <div className="space-y-4 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-5">
                <h2 className="text-sm font-semibold text-[#1D1D1F]">
                  Hitos de Pago del Cliente (Pendiente / Facturado / Cobrado)
                </h2>
                <div className="space-y-3">
                  {order.paymentMilestones
                    .filter((m) => m.enabled)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="space-y-2.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-[#1D1D1F]">
                              {m.label}
                            </div>
                            <div className="text-[11px] text-[#6E6E73]">
                              {m.triggerDescription}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#1D1D1F]">
                              {formatCOP(m.amount)}
                            </span>
                            <PaymentStateBadge state={m.status} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5EA] pt-2">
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
                                  updateClientPaymentStatus(
                                    order.code,
                                    m.id,
                                    st
                                  )
                                }
                                className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                                  m.status === st
                                    ? "bg-[#1D1D1F] text-[#FFFFFF]"
                                    : "text-[#6E6E73]"
                                }`}
                              >
                                {st === "PENDIENTE"
                                  ? "1. Pendiente"
                                  : st === "FACTURADO"
                                    ? "2. Facturado"
                                    : "3. Cobrado"}
                              </button>
                            ))}
                          </div>
                          {m.invoiceNumber && (
                            <span className="text-[11px] text-[#6E6E73]">
                              Factura: <strong>{m.invoiceNumber}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Módulo de Compras (Fase 3) */}
              <div className="space-y-4 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#1D1D1F]">
                    Facturas de Proveedores (Fase 3 · Suma al P&G Real)
                  </h2>
                  <Receipt className="h-4 w-4 text-[#6E6E73]" />
                </div>

                <form
                  onSubmit={handleAddInvoice}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => setSelectedSupplierId(e.target.value)}
                      className="w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1.5 text-xs"
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      required
                      placeholder="N° Factura"
                      value={invoiceNumberInput}
                      onChange={(e) => setInvoiceNumberInput(e.target.value)}
                      className="w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="Valor $"
                      value={invoiceAmountInput}
                      onChange={(e) => setInvoiceAmountInput(e.target.value)}
                      className="w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1.5 text-right font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-8">
                    <input
                      type="text"
                      placeholder="Descripción de insumos..."
                      value={invoiceDescInput}
                      onChange={(e) => setInvoiceDescInput(e.target.value)}
                      className="w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <button
                      type="submit"
                      className="w-full rounded bg-[#1D1D1F] py-1.5 font-medium text-[#FFFFFF]"
                    >
                      + Cargar Factura
                    </button>
                  </div>
                </form>

                <div className="overflow-hidden rounded-lg border border-[#E5E5EA] bg-[#FFFFFF]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                        <th className="px-3 py-2 font-medium">Factura</th>
                        <th className="px-3 py-2 font-medium">Proveedor</th>
                        <th className="px-3 py-2 text-right font-medium">
                          Valor ($)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5EA]">
                      {order.supplierInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="px-3 py-2 font-semibold">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium">
                              {inv.supplierName}
                            </div>
                            <div className="text-[11px] text-[#6E6E73]">
                              {inv.description}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {formatCOP(inv.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-[#E5E5EA] bg-[#F5F5F7] font-semibold">
                        <td colSpan={2} className="px-3 py-2">
                          Total Real Materias Primas
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatCOP(effectiveRealCosts.materiasPrimas)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Estado de Resultados P&G Proyectado vs. Real */}
            <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7]/60 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[#1D1D1F]">
                  Estado de Resultados: P&G Proyectado vs. Real ({order.code})
                </h2>
                <span className="font-semibold text-[#16A34A]">
                  Utilidad Real: {formatCOP(pyg.real.utilidadPesos)} (
                  {formatPercentage(pyg.real.margenPct)})
                </span>
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                    <th className="px-5 py-2.5 font-medium">Concepto P&G</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Proyectado
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">Real</th>
                    <th className="px-5 py-2.5 text-right font-medium">
                      Variación
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  <tr className="font-semibold text-[#1D1D1F]">
                    <td className="px-5 py-3">
                      Ingreso Neto (Valor Base antes de impuestos)
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCOP(pyg.ingresoNeto)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCOP(pyg.ingresoNeto)}
                    </td>
                    <td className="px-5 py-3 text-right text-[#6E6E73]">$0</td>
                  </tr>
                  {pyg.rubros.map((r) => (
                    <tr key={r.key}>
                      <td className="px-5 py-2.5 text-[#6E6E73]">
                        (-) {r.label}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatCOP(r.proyectado)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        {formatCOP(r.real)}
                      </td>
                      <td
                        className={`px-5 py-2.5 text-right font-medium ${
                          r.diferenciaPesos > 0
                            ? "text-[#DC2626]"
                            : "text-[#16A34A]"
                        }`}
                      >
                        {r.diferenciaPesos > 0 ? "+" : ""}
                        {formatCOP(r.diferenciaPesos)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#F5F5F7] font-semibold text-[#1D1D1F]">
                    <td className="px-5 py-3">
                      Utilidad Operativa ($) y Margen (%)
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCOP(pyg.proyectado.utilidadPesos)} (
                      {formatPercentage(pyg.proyectado.margenPct)})
                    </td>
                    <td className="px-4 py-3 text-right text-[#16A34A]">
                      {formatCOP(pyg.real.utilidadPesos)} (
                      {formatPercentage(pyg.real.margenPct)})
                    </td>
                    <td
                      className={`px-5 py-3 text-right ${
                        pyg.variacionUtilidadPesos < 0
                          ? "text-[#DC2626]"
                          : "text-[#16A34A]"
                      }`}
                    >
                      {pyg.variacionUtilidadPesos > 0 ? "+" : ""}
                      {formatCOP(pyg.variacionUtilidadPesos)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ARCHIVOS Y PAQUETE TÉCNICO */}
        {activeTab === "ARCHIVOS_TECNICOS" && (
          <div className="space-y-6 p-6 text-xs">
            {/* Bloque Sincronizado de Visita 0 (Carga real de Fotos, Video, PDF y Acta) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1D1D1F]">
                  Fase 1 · Visita 0 (Sincronizado en tiempo real con /visitas)
                </span>
                <Link
                  href="/visitas"
                  className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:underline"
                >
                  Abrir módulo Visitas y Actas →
                </Link>
              </div>
              <VisitaZeroDocumentGrid
                order={order}
                onUpdateGates={(updater) =>
                  updateOrderByCode(order.code, (o) => ({
                    ...o,
                    gates: updater(o.gates),
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-[#E5E5EA] pt-6 md:grid-cols-2">
              {/* Fase 0: Contrato */}
              <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-4">
                <div className="flex items-center justify-between font-semibold text-[#1D1D1F]">
                  <span>Fase 0 · Creación O.T.</span>
                  {order.gates.fase0ContratoFirmadoFile &&
                  order.gates.fase0CopiaOtEnviadaCliente ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#DC2626]" />
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6E6E73]">
                    Contrato Firmado (PDF)
                  </label>
                  <input
                    type="text"
                    value={order.gates.fase0ContratoFirmadoFile}
                    onChange={(e) =>
                      updateOrderByCode(order.code, (o) => ({
                        ...o,
                        gates: {
                          ...o.gates,
                          fase0ContratoFirmadoFile: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
                  />
                </div>
                <label className="flex items-center gap-2 font-medium text-[#1D1D1F]">
                  <input
                    type="checkbox"
                    checked={order.gates.fase0CopiaOtEnviadaCliente}
                    onChange={(e) =>
                      updateOrderByCode(order.code, (o) => ({
                        ...o,
                        gates: {
                          ...o.gates,
                          fase0CopiaOtEnviadaCliente: e.target.checked,
                        },
                      }))
                    }
                  />
                  Copia de O.T. enviada al cliente
                </label>
              </div>

            {/* Fase 2: Desarrollo */}
            <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/50 p-4">
              <div className="flex items-center justify-between font-semibold text-[#1D1D1F]">
                <span>Fase 2 · Desarrollo del Proyecto</span>
                {order.gates.fase2RenderFile &&
                order.gates.fase2PlanosCorteFile &&
                order.gates.fase2ListadoInsumosFile ? (
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                ) : (
                  <Lock className="h-4 w-4 text-[#DC2626]" />
                )}
              </div>
              <input
                type="text"
                placeholder="Render 3D (.pdf)"
                value={order.gates.fase2RenderFile}
                onChange={(e) =>
                  updateOrderByCode(order.code, (o) => ({
                    ...o,
                    gates: { ...o.gates, fase2RenderFile: e.target.value },
                  }))
                }
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
              <input
                type="text"
                placeholder="Planos de Corte (.pdf)"
                value={order.gates.fase2PlanosCorteFile}
                onChange={(e) =>
                  updateOrderByCode(order.code, (o) => ({
                    ...o,
                    gates: { ...o.gates, fase2PlanosCorteFile: e.target.value },
                  }))
                }
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
              <input
                type="text"
                placeholder="Listado de Insumos (.xlsx)"
                value={order.gates.fase2ListadoInsumosFile}
                onChange={(e) =>
                  updateOrderByCode(order.code, (o) => ({
                    ...o,
                    gates: {
                      ...o.gates,
                      fase2ListadoInsumosFile: e.target.value,
                    },
                  }))
                }
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
              {(!order.gates.fase2RenderFile ||
                !order.gates.fase2PlanosCorteFile ||
                !order.gates.fase2ListadoInsumosFile) && (
                <button
                  type="button"
                  onClick={() =>
                    updateOrderByCode(order.code, (o) => ({
                      ...o,
                      gates: {
                        ...o.gates,
                        fase2RenderFile: `Render_Aprobado_${o.code}.pdf`,
                        fase2PlanosCorteFile: `Planos_Corte_${o.code}.pdf`,
                        fase2ListadoInsumosFile: `Listado_Insumos_${o.code}.xlsx`,
                      },
                    }))
                  }
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] py-1.5 font-medium"
                >
                  Cargar Paquete Técnico Completo
                </button>
              )}
            </div>
            </div>
          </div>
        )}

        {/* TAB 4: HISTORIAL Y NOTIFICACIONES AL CLIENTE */}
        {activeTab === "HISTORIAL_NOTIFICACIONES" && (
          <div className="divide-y divide-[#E5E5EA] p-6 text-xs tabular-nums">
            {order.notifications.map((notif) => (
              <div
                key={notif.id}
                className="flex flex-wrap items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#1D1D1F]" />
                    <span className="font-semibold text-[#1D1D1F]">
                      {notif.subject}
                    </span>
                  </div>
                  <p className="text-[#6E6E73]">{notif.summary}</p>
                </div>
                <div className="text-right text-[11px] text-[#86868B]">
                  <div>Destinatario: {notif.recipientEmail}</div>
                  <div>{notif.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {isEditModalOpen && (
        <EditOrderModal
          order={order}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}

      {isDeleteModalOpen && (
        <DeleteOrderModal
          order={order}
          onClose={() => setIsDeleteModalOpen(false)}
          onDeleted={() => router.replace("/ordenes")}
        />
      )}
    </div>
  );
}
