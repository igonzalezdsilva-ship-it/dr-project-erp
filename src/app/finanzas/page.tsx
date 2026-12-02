"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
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
import {
  ContractorInvoiceEntity,
  ContractorInvoiceStatus,
} from "@/types/tenant";

type FinanceTab = "CARTERA_PYG" | "CUENTAS_COBRO";

function InvoiceStatusBadge({ status }: { status: ContractorInvoiceStatus }) {
  if (status === "PAGADA") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
        <CheckCircle2 className="h-3 w-3" />
        Pagada
      </span>
    );
  }
  if (status === "APROBADA") {
    return (
      <span className="inline-flex rounded-full border border-[#BBF7D0] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
        Aprobada
      </span>
    );
  }
  if (status === "RADICADA") {
    return (
      <span className="inline-flex rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#D97706]">
        Radicada
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#6E6E73]">
      Borrador
    </span>
  );
}

export default function FinanzasYCarteraPage() {
  const {
    currentTenant,
    orders,
    users,
    dashboardMetrics,
    hasPermission,
    updateClientPaymentStatus,
    contractorInvoices,
    nextContractorInvoiceCode,
    createContractorInvoice,
    updateContractorInvoiceStatus,
    deleteContractorInvoice,
  } = useAppStore();

  const canViewPyG = hasPermission("VIEW_PYG_NET_PROFIT");
  const canApprovePayments = hasPermission("APPROVE_FINAL_PAYMENTS");

  const [activeTab, setActiveTab] = useState<FinanceTab>("CARTERA_PYG");
  const [roleFilter, setRoleFilter] = useState<
    "ALL" | "CARPINTERO" | "INSTALADOR"
  >("ALL");

  // Modal Nueva Cuenta de Cobro
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);
  const [formRole, setFormRole] = useState<"CARPINTERO" | "INSTALADOR">(
    "CARPINTERO"
  );
  const [formContractorId, setFormContractorId] = useState("");
  const [formOrderCode, setFormOrderCode] = useState(orders[0]?.code ?? "");
  const [formMilestoneId, setFormMilestoneId] = useState("");
  const [formDoc, setFormDoc] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formBankInfo, setFormBankInfo] = useState("");
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formConcept, setFormConcept] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Vista Previa / Imprimir Cuenta de Cobro
  const [previewInvoice, setPreviewInvoice] =
    useState<ContractorInvoiceEntity | null>(null);

  const contractorsForRole = useMemo(
    () => users.filter((u) => u.role === formRole && u.active),
    [users, formRole]
  );

  const selectedOrderForForm = useMemo(
    () => orders.find((o) => o.code === formOrderCode) ?? orders[0] ?? null,
    [orders, formOrderCode]
  );

  const milestonesForForm = useMemo(() => {
    if (!selectedOrderForForm) return [];
    return formRole === "CARPINTERO"
      ? selectedOrderForForm.carpenterPayments
      : selectedOrderForForm.installerPayments;
  }, [selectedOrderForForm, formRole]);

  const filteredInvoices = useMemo(() => {
    if (roleFilter === "ALL") return contractorInvoices;
    return contractorInvoices.filter((i) => i.contractorRole === roleFilter);
  }, [contractorInvoices, roleFilter]);

  const contractorTotals = useMemo(() => {
    const totalRadicado = contractorInvoices
      .filter((i) => i.status !== "PAGADA")
      .reduce((sum, i) => sum + i.amount, 0);
    const totalPagado = contractorInvoices
      .filter((i) => i.status === "PAGADA")
      .reduce((sum, i) => sum + i.amount, 0);
    return { totalRadicado, totalPagado };
  }, [contractorInvoices]);

  function openNewInvoiceModal() {
    const defaultRole: "CARPINTERO" | "INSTALADOR" = "CARPINTERO";
    const firstOrder = orders[0] ?? null;
    const firstContractor =
      users.find((u) => u.role === defaultRole && u.active) ?? null;
    const firstMilestone = firstOrder?.carpenterPayments[0] ?? null;

    setFormRole(defaultRole);
    setFormContractorId(firstContractor?.id ?? "");
    setFormOrderCode(firstOrder?.code ?? "");
    setFormMilestoneId(firstMilestone?.id ?? "");
    setFormDoc("");
    setFormPhone(firstContractor?.phone ?? "");
    setFormBankInfo("");
    setFormAmount(firstMilestone?.amount ?? 0);
    setFormConcept(
      firstMilestone && firstOrder
        ? `${firstMilestone.label} — ${firstOrder.code} (${firstOrder.clientName})`
        : ""
    );
    setFormNotes("");
    setFormError(null);
    setIsNewInvoiceOpen(true);
  }

  function handleRoleChange(nextRole: "CARPINTERO" | "INSTALADOR") {
    setFormRole(nextRole);
    const nextContractor =
      users.find((u) => u.role === nextRole && u.active) ?? null;
    setFormContractorId(nextContractor?.id ?? "");
    setFormPhone(nextContractor?.phone ?? "");
    const order = selectedOrderForForm;
    const milestones =
      nextRole === "CARPINTERO"
        ? order?.carpenterPayments ?? []
        : order?.installerPayments ?? [];
    const first = milestones[0] ?? null;
    setFormMilestoneId(first?.id ?? "");
    setFormAmount(first?.amount ?? 0);
    setFormConcept(
      first && order ? `${first.label} — ${order.code} (${order.clientName})` : ""
    );
  }

  function handleOrderChange(nextOrderCode: string) {
    setFormOrderCode(nextOrderCode);
    const order = orders.find((o) => o.code === nextOrderCode) ?? null;
    const milestones =
      formRole === "CARPINTERO"
        ? order?.carpenterPayments ?? []
        : order?.installerPayments ?? [];
    const first = milestones[0] ?? null;
    setFormMilestoneId(first?.id ?? "");
    setFormAmount(first?.amount ?? 0);
    setFormConcept(
      first && order ? `${first.label} — ${order.code} (${order.clientName})` : ""
    );
  }

  function handleMilestoneChange(nextMilestoneId: string) {
    setFormMilestoneId(nextMilestoneId);
    const ms = milestonesForForm.find((m) => m.id === nextMilestoneId);
    if (ms && selectedOrderForForm) {
      setFormAmount(ms.amount);
      setFormConcept(
        `${ms.label} — ${selectedOrderForForm.code} (${selectedOrderForForm.clientName})`
      );
    }
  }

  function handleCreateInvoiceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const ms = milestonesForForm.find((m) => m.id === formMilestoneId);
    const res = createContractorInvoice({
      orderCode: formOrderCode,
      contractorId: formContractorId,
      contractorRole: formRole,
      contractorDocument: formDoc,
      contractorPhone: formPhone,
      bankInfo: formBankInfo,
      milestoneId: formMilestoneId,
      milestoneLabel: ms?.label ?? "Corte de obra / fabricación",
      concept: formConcept,
      amount: formAmount,
      notes: formNotes,
    });
    if (!res.ok) {
      setFormError(res.error ?? "No se pudo generar la cuenta de cobro.");
      return;
    }
    setIsNewInvoiceOpen(false);
    if (res.invoice) {
      setPreviewInvoice(res.invoice);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Finanzas y Cartera
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            {canViewPyG
              ? "Recaudos de clientes, P&G por proyecto y Cuentas de Cobro para Carpinteros e Instaladores."
              : "Gestión de facturación, cartera de clientes y cuentas de cobro de contratistas."}
          </p>
        </div>

        {/* Segmented Control estilo Apple */}
        <div
          role="tablist"
          className="inline-flex rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-1 text-xs"
        >
          <button
            type="button"
            onClick={() => setActiveTab("CARTERA_PYG")}
            className={`rounded-lg px-3.5 py-2 font-medium transition-colors ${
              activeTab === "CARTERA_PYG"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            Cartera y P&G
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("CUENTAS_COBRO")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium transition-colors tabular-nums ${
              activeTab === "CUENTAS_COBRO"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            <span>Cuentas de Cobro (Contratistas)</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                activeTab === "CUENTAS_COBRO"
                  ? "bg-white/20 text-white"
                  : "bg-[#F5F5F7] text-[#6E6E73]"
              }`}
            >
              {contractorInvoices.length}
            </span>
          </button>
        </div>
      </div>

      {/* Resumen Financiero Superior */}
      <div
        className={`grid grid-cols-1 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] sm:divide-x sm:divide-y-0 tabular-nums print:hidden ${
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
          <div className="text-xs text-[#6E6E73]">
            {activeTab === "CUENTAS_COBRO"
              ? "Cuentas Contratistas Pendientes"
              : "Facturado por Cobrar"}
          </div>
          <div className="mt-1 text-lg font-semibold text-[#D97706]">
            {activeTab === "CUENTAS_COBRO"
              ? formatCOP(contractorTotals.totalRadicado)
              : formatCOP(dashboardMetrics.facturadoPendienteCobro)}
          </div>
        </div>
        {canViewPyG && (
          <div className="p-4">
            <div className="text-xs text-[#6E6E73]">
              {activeTab === "CUENTAS_COBRO"
                ? "Pagado a Contratistas"
                : "Utilidad Real P&G"}
            </div>
            <div className="mt-1 text-lg font-semibold text-[#1D1D1F]">
              {activeTab === "CUENTAS_COBRO"
                ? formatCOP(contractorTotals.totalPagado)
                : `${formatCOP(dashboardMetrics.utilidadRealTotal)} (${formatPercentage(dashboardMetrics.margenRealPromedioPct)})`}
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          PESTAÑA 1: CARTERA DE CLIENTES Y MATRIZ P&G
         ==================================================================== */}
      {activeTab === "CARTERA_PYG" && (
        <div className="space-y-8 print:hidden">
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
                    <th className="px-4 py-3 text-right font-medium">
                      Monto ($)
                    </th>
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
                                    updateClientPaymentStatus(
                                      order.code,
                                      m.id,
                                      st
                                    )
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
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-5 py-4 text-xs text-[#6E6E73]">
              <Lock className="h-4 w-4 shrink-0 text-[#1D1D1F]" />
              <span>
                La matriz de Utilidad Neta (P&G) y márgenes está reservada al
                rol <strong className="text-[#1D1D1F]">Administrador</strong>.
              </span>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          PESTAÑA 2: CUENTAS DE COBRO (CARPINTERO E INSTALADOR)
         ==================================================================== */}
      {activeTab === "CUENTAS_COBRO" && (
        <section className="space-y-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs tabular-nums">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "Todos" },
                  { id: "CARPINTERO", label: "Carpinteros (50/50)" },
                  { id: "INSTALADOR", label: "Instaladores (30/40/30)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 font-medium ${
                    roleFilter === tab.id
                      ? "bg-[#1D1D1F] text-[#FFFFFF]"
                      : "text-[#6E6E73] hover:bg-[#F5F5F7]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openNewInvoiceModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-3.5 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva Cuenta de Cobro ({nextContractorInvoiceCode})
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                    <th className="px-4 py-3 font-medium">Consecutivo / Fecha</th>
                    <th className="px-4 py-3 font-medium">Contratista / Rol</th>
                    <th className="px-4 py-3 font-medium">O.T. / Hito</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Valor ($)
                    </th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {filteredInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="transition-colors hover:bg-[#F5F5F7]/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="font-semibold text-[#1D1D1F]">
                          {inv.code}
                        </div>
                        <div className="text-[11px] text-[#86868B]">
                          {inv.issuedAt}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1D1D1F]">
                          {inv.contractorName}
                        </div>
                        <div className="text-[11px] text-[#6E6E73]">
                          {inv.contractorRole === "CARPINTERO"
                            ? "Carpintero"
                            : "Instalador"}{" "}
                          · {inv.bankInfo}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/ordenes/${inv.orderCode}`}
                          className="font-semibold text-[#1D1D1F] hover:underline"
                        >
                          {inv.orderCode}
                        </Link>
                        <div className="text-[11px] text-[#6E6E73]">
                          {inv.milestoneLabel}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-[#1D1D1F]">
                        {formatCOP(inv.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <InvoiceStatusBadge status={inv.status} />
                        {inv.paidAt && (
                          <div className="mt-0.5 text-[10px] text-[#86868B]">
                            Pagada {inv.paidAt}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Ver / PDF
                          </button>

                          {inv.status !== "PAGADA" && canApprovePayments && (
                            <button
                              type="button"
                              onClick={() =>
                                updateContractorInvoiceStatus(
                                  inv.id,
                                  "PAGADA",
                                  `Comprobante ${inv.code}`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 font-medium text-[#FFFFFF] hover:bg-[#15803D]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Marcar Pagada
                            </button>
                          )}

                          {inv.status !== "PAGADA" && (
                            <button
                              type="button"
                              onClick={() => deleteContractorInvoice(inv.id)}
                              title="Eliminar cuenta de cobro"
                              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#DC2626] hover:bg-[#FEE2E2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-[#86868B]"
                      >
                        No hay cuentas de cobro registradas para este filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          MODAL: + NUEVA CUENTA DE COBRO (CARPINTERO / INSTALADOR)
         ==================================================================== */}
      {isNewInvoiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4 print:hidden">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#1D1D1F] tabular-nums">
                  Generar Cuenta de Cobro ({nextContractorInvoiceCode})
                </h2>
                <p className="text-xs text-[#6E6E73]">
                  Vinculada a hitos de pago de Carpintero (50/50) o Instalador
                  (30/40/30).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewInvoiceOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateInvoiceSubmit}
              className="space-y-4 p-6 text-xs"
            >
              {formError && (
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 font-medium text-[#DC2626]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Tipo de Contratista *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) =>
                      handleRoleChange(
                        e.target.value as "CARPINTERO" | "INSTALADOR"
                      )
                    }
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  >
                    <option value="CARPINTERO">Carpintero (Taller)</option>
                    <option value="INSTALADOR">Instalador (Obra)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Contratista Beneficiario *
                  </label>
                  <select
                    required
                    value={formContractorId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setFormContractorId(id);
                      const user = contractorsForRole.find((u) => u.id === id);
                      if (user) setFormPhone(user.phone);
                    }}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  >
                    {contractorsForRole.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Orden de Trabajo (O.T.) *
                  </label>
                  <select
                    required
                    value={formOrderCode}
                    onChange={(e) => handleOrderChange(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 tabular-nums"
                  >
                    {orders.map((o) => (
                      <option key={o.code} value={o.code}>
                        {o.code} · {o.clientName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Hito de Pago *
                  </label>
                  <select
                    value={formMilestoneId}
                    onChange={(e) => handleMilestoneChange(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  >
                    {milestonesForForm.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({formatCOP(m.amount)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Cédula / NIT Contratista *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. CC 79.812.440"
                    value={formDoc}
                    onChange={(e) => setFormDoc(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Valor a Cobrar (COP) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={10000}
                    value={formAmount}
                    onChange={(e) => setFormAmount(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Datos Bancarios (Banco / Tipo / Número o Nequi / Daviplata) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Bancolombia Ahorros 402-881920-11 o Nequi 315 622 1904"
                  value={formBankInfo}
                  onChange={(e) => setFormBankInfo(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Concepto de la Cuenta de Cobro *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formConcept}
                  onChange={(e) => setFormConcept(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5EA] p-2.5"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Observaciones / Descuentos (opcional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ej. Sin retenciones adicionales"
                  className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                <button
                  type="button"
                  onClick={() => setIsNewInvoiceOpen(false)}
                  className="rounded-lg border border-[#E5E5EA] px-4 py-2 font-medium text-[#6E6E73]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D1D1F] px-5 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  Generar Cuenta de Cobro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: VISTA PREVIA E IMPRESIÓN PDF DE CUENTA DE COBRO
         ==================================================================== */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4 print:static print:bg-white print:p-0">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] print:max-h-none print:rounded-none print:border-0">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4 print:hidden">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F] tabular-nums">
                <span>Cuenta de Cobro {previewInvoice.code}</span>
                <InvoiceStatusBadge status={previewInvoice.status} />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-6 p-8 text-xs tabular-nums">
              <div className="border-b border-[#E5E5EA] pb-5 text-center">
                <p className="text-xs font-medium uppercase tracking-wider text-[#6E6E73]">
                  Documento Equivalente · Prestación de Servicios
                </p>
                <h2 className="mt-1 text-xl font-semibold text-[#1D1D1F]">
                  CUENTA DE COBRO No. {previewInvoice.code}
                </h2>
                <p className="mt-1 text-xs text-[#6E6E73]">
                  Fecha de emisión: <strong>{previewInvoice.issuedAt}</strong> ·
                  Referencia: <strong>{previewInvoice.orderCode}</strong>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 sm:grid-cols-2">
                <div>
                  <span className="flex items-center gap-1 text-[11px] text-[#6E6E73]">
                    <Building2 className="h-3 w-3" />
                    DEBE A (Empresa pagadora):
                  </span>
                  <p className="mt-1 font-semibold text-[#1D1D1F]">
                    {currentTenant.nombreComercial}
                  </p>
                  <p className="text-[#6E6E73]">NIT: {currentTenant.nit}</p>
                </div>
                <div>
                  <span className="text-[11px] text-[#6E6E73]">
                    BENEFICIARIO (
                    {previewInvoice.contractorRole === "CARPINTERO"
                      ? "Carpintero"
                      : "Instalador"}
                    ):
                  </span>
                  <p className="mt-1 font-semibold text-[#1D1D1F]">
                    {previewInvoice.contractorName}
                  </p>
                  <p className="text-[#6E6E73]">
                    {previewInvoice.contractorDocument} · Tel.{" "}
                    {previewInvoice.contractorPhone}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E5EA] p-4">
                <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-3">
                  <span className="font-semibold text-[#1D1D1F]">
                    LA SUMA DE:
                  </span>
                  <span className="text-lg font-semibold text-[#1D1D1F]">
                    {formatCOP(previewInvoice.amount)} COP
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#6E6E73]">
                    POR CONCEPTO DE:
                  </div>
                  <p className="text-xs leading-relaxed text-[#1D1D1F]">
                    {previewInvoice.concept}
                  </p>
                  <div className="pt-2 text-[11px] text-[#6E6E73]">
                    <strong>Hito asociado:</strong>{" "}
                    {previewInvoice.milestoneLabel}
                  </div>
                  {previewInvoice.notes && (
                    <div className="text-[11px] text-[#6E6E73]">
                      <strong>Notas:</strong> {previewInvoice.notes}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                <div className="text-[11px] font-medium text-[#6E6E73]">
                  FAVOR CONSIGNAR O TRANSFERIR A:
                </div>
                <p className="mt-1 font-semibold text-[#1D1D1F]">
                  {previewInvoice.bankInfo}
                </p>
                {previewInvoice.status === "PAGADA" && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#16A34A]">
                    Pagada el {previewInvoice.paidAt} · Ref:{" "}
                    {previewInvoice.paymentReference}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 text-center">
                <div className="border-t border-[#1D1D1F]/40 pt-2">
                  <div className="font-semibold text-[#1D1D1F]">
                    {previewInvoice.contractorName}
                  </div>
                  <div className="text-[11px] text-[#6E6E73]">
                    {previewInvoice.contractorDocument} · Firma Contratista
                  </div>
                </div>
                <div className="border-t border-[#1D1D1F]/40 pt-2">
                  <div className="font-semibold text-[#1D1D1F]">
                    {currentTenant.nombreComercial}
                  </div>
                  <div className="text-[11px] text-[#6E6E73]">
                    Aprobación y Recibido PMO / Dirección
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
